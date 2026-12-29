import { lookup } from "node:dns/promises"
import { isIPv6, type LookupFunction } from "node:net"
import { Injectable } from "@nestjs/common"
import { Agent, request as undiciRequest, type Dispatcher } from "undici"
import { isRecord } from "@modules/platform/primitives"
import { HttpError, HttpErrorCode } from "./errors/http.error"
import type { RawAnswer, RawRequest, RawSender } from "./raw-sender.port"

/** The most of an answer that is kept. */
const MAX_ANSWER_BYTES = 65_536

/** A name lookup that only ever answers `address`. */
const pinned = (address: string): LookupFunction => {
    const family = isIPv6(address) ? 6 : 4
    return (_hostname, options, callback) => {
        if (options.all) callback(null, [{ address, family }])
        else callback(null, address, family)
    }
}

@Injectable()
/** The RawSender over undici: connects only to the checked address, follows no redirect and reads no proxy setting. */
export class UndiciRawSender implements RawSender {
    /** Every address of the host name. */
    async resolve(hostname: string): Promise<Array<string>> {
        const found = await lookup(hostname, { all: true })
        return found.map((entry) => entry.address)
    }

    /** Sends the call over its own short-lived connection. */
    async send(request: RawRequest): Promise<RawAnswer> {
        const agent = new Agent({ connect: { lookup: pinned(request.address) } })
        try {
            const answer = await undiciRequest(request.url, {
                method: request.method,
                headers: { ...request.headers },
                ...(request.body === undefined ? {} : { body: request.body }),
                dispatcher: agent,
                signal: AbortSignal.timeout(request.timeoutMs),
            })
            return {
                status: answer.statusCode,
                headers: this.headersOf(answer.headers),
                body: await this.textOf(answer),
            }
        } catch (cause) {
            const timedOut = isRecord(cause) && cause.name === "TimeoutError"
            throw new HttpError({ code: timedOut ? HttpErrorCode.Timeout : HttpErrorCode.Network, cause })
        } finally {
            await agent.destroy()
        }
    }

    private async textOf(answer: Dispatcher.ResponseData): Promise<string> {
        const bytes = Buffer.from(await answer.body.arrayBuffer())
        return bytes.subarray(0, MAX_ANSWER_BYTES).toString("utf8")
    }

    private headersOf(headers: Dispatcher.ResponseData["headers"]): Record<string, string> {
        return Object.fromEntries(
            Object.entries(headers).flatMap(([name, value]) =>
                value === undefined ? [] : [[name, Array.isArray(value) ? value.join(", ") : value]],
            ),
        )
    }
}
