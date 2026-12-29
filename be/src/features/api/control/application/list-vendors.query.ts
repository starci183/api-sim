import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlViewService } from "@modules/platform/simulation"
import type { ListVendorsRequest } from "./list-vendors.contracts"

type VendorSummary = Awaited<ReturnType<ControlViewService["vendors"]>>[number]

/** Asks for every vendor in short. */
export class ListVendorsQuery extends Query<Array<VendorSummary>> {
    constructor(readonly params: PublicExecuteParams<ListVendorsRequest>) {
        super()
    }
}
