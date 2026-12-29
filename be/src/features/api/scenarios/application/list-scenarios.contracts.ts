/** What the operation takes. */
export interface ListScenariosRequest {
    /** The vendor whose stories are asked for, or `across`; every story when absent. */
    readonly vendor: string | undefined
}
