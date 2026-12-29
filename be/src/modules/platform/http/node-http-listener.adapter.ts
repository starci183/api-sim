import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http"
import { Injectable } from "@nestjs/common"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { HttpLogEvent } from "./http.log-events"
import type { HttpListener, ListenRequest, ListeningServer } from "./http-listener.port"

const TOO_LARGE = 413
const FAILED = 500

@Injectable()
/** The HttpListener over `node:http`: collects the raw bytes of a call within the limit and writes the answer back untouched. */
export class NodeHttpListener implements HttpListener {
    constructor(@InjectLogger() private readonly logger: Logger) {}

    /** Binds one server and answers once it is listening. */
    listen(request: ListenRequest): Promise<ListeningServer> {
        const server = createServer((incoming, outgoing) => {
            void this.serve(request, incoming, outgoing)
        })
        return new Promise((resolve, reject) => {
            server.once("error", reject)
            server.listen(request.port, request.host, () => {
                server.off("error", reject)
                resolve(this.listeningServer(server, request))
            })
        })
    }

    private listeningServer(server: Server, request: ListenRequest): ListeningServer {
        const bound = server.address()
        const known = typeof bound === "object" && bound !== null
        return {
            address: known ? bound.address : request.host,
            port: known ? bound.port : request.port,
            isListening: () => server.listening,
            close: () => this.stop(server),
        }
    }

    private stop(server: Server): Promise<void> {
        return new Promise((done) => {
            server.close(() => done())
            server.closeAllConnections()
        })
    }

    private async serve(request: ListenRequest, incoming: IncomingMessage, outgoing: ServerResponse): Promise<void> {
        try {
            const rawBody = await this.read(incoming, request.maxBodyBytes)
            if (rawBody === null) {
                outgoing.writeHead(TOO_LARGE, { "content-type": "text/plain", connection: "close" }).end("Too large")
                return
            }
            const answer = await request.onCall({
                method: incoming.method ?? "GET",
                target: incoming.url ?? "/",
                headers: this.headersOf(incoming),
                rawBody,
            })
            outgoing.writeHead(answer.status, { ...answer.headers, "content-length": answer.body.length })
            outgoing.end(answer.body)
        } catch (error) {
            this.logger.error(HttpLogEvent.ListenerFailed, error)
            if (!outgoing.headersSent) outgoing.writeHead(FAILED, { "content-type": "text/plain" })
            outgoing.end()
        }
    }

    /** The whole body, or null when it passes the limit; the rest is drained so the answer can still be read. */
    private read(incoming: IncomingMessage, limit: number): Promise<Buffer | null> {
        return new Promise((resolve, reject) => {
            const chunks: Array<Buffer> = []
            let size = 0
            incoming.on("data", (chunk: Buffer) => {
                size += chunk.length
                if (size <= limit) chunks.push(chunk)
            })
            incoming.on("end", () => resolve(size > limit ? null : Buffer.concat(chunks)))
            incoming.on("error", reject)
        })
    }

    private headersOf(incoming: IncomingMessage): Record<string, string> {
        return Object.fromEntries(
            Object.entries(incoming.headers).flatMap(([name, value]) =>
                value === undefined ? [] : [[name, Array.isArray(value) ? value.join(", ") : value]],
            ),
        )
    }
}
