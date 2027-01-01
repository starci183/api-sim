import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlViewer } from "@modules/platform/simulation"
import type { ReadViewerRequest } from "./read-viewer.contracts"

/** Asks what the caller may do here. */
export class ReadViewerQuery extends Query<ControlViewer> {
    constructor(readonly params: PublicExecuteParams<ReadViewerRequest>) {
        super()
    }
}
