import { injector, type TypedParameterDecorator } from "@modules/platform/composition"
import type { HttpListener } from "./http-listener.port"
import type { HttpOptions } from "./http.options"
import type { HttpClient } from "./http.port"
import type { RawSender } from "./raw-sender.port"

/** Token of the http options, exported so a spec can provide it. */
export const HTTP_OPTIONS: unique symbol = Symbol("platform.http.options")

/** Token of the HttpClient port. */
export const HTTP_CLIENT: unique symbol = Symbol("platform.http.client")

/** Injects the options of the http capability. Parameter type: HttpOptions. */
export const InjectHttpOptions = (): TypedParameterDecorator<HttpOptions> => injector<HttpOptions>(HTTP_OPTIONS)

/** Injects the HttpClient port. Parameter type: HttpClient. */
export const InjectHttpClient = (): TypedParameterDecorator<HttpClient> => injector<HttpClient>(HTTP_CLIENT)

/** Token of the HttpListener port. */
export const HTTP_LISTENER: unique symbol = Symbol("platform.http.listener")

/** Token of the RawSender port. */
export const RAW_SENDER: unique symbol = Symbol("platform.http.raw-sender")

/** Injects the listener port. Parameter type: HttpListener. */
export const InjectHttpListener = (): TypedParameterDecorator<HttpListener> => injector<HttpListener>(HTTP_LISTENER)

/** Injects the raw sender port. Parameter type: RawSender. */
export const InjectRawSender = (): TypedParameterDecorator<RawSender> => injector<RawSender>(RAW_SENDER)
