import type { HaravanBucket } from "./haravan.contracts"

/** How many calls the bucket holds. */
export const BUCKET_SIZE = 80

/** How many leave it in a second. */
export const BUCKET_LEAK = 4

const SECOND_MS = 1000

/** Whether one more call fits, and how full the bucket then is. */
export interface BucketTake {
    /** False when the call is over the limit. */
    readonly isTaken: boolean
    /** The header `X-Haravan-Api-Call-Limit`. */
    readonly header: string
}

/** Lets the bucket leak up to `now`, then puts one call in when it fits. */
export const takeCall = (bucket: HaravanBucket, now: number): BucketTake => {
    const leaked = Math.max(0, (now - bucket.at) / SECOND_MS) * BUCKET_LEAK
    const level = Math.max(0, bucket.level - leaked)
    const isTaken = level + 1 <= BUCKET_SIZE
    bucket.level = isTaken ? level + 1 : level
    bucket.at = now
    return { isTaken, header: `${Math.min(BUCKET_SIZE, Math.ceil(bucket.level))}/${BUCKET_SIZE}` }
}
