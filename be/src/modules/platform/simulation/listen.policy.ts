/** The address every port binds unless the operator says otherwise: this machine only. */
export const LOOPBACK_ADDRESS = "127.0.0.1"

/** The address to bind; nothing declared means this machine only. */
export const listenAddress = (declared: string | undefined): string => declared ?? LOOPBACK_ADDRESS

/** The hosts of a comma list, lower-cased, without blanks. */
export const hostList = (declared: string | undefined): Array<string> =>
    (declared ?? "")
        .split(",")
        .map((host) => host.trim().toLowerCase())
        .filter((host) => host !== "")
