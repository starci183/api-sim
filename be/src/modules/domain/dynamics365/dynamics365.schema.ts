import { z } from "zod"

const TEXT_MAX = 300
const LONG_MAX = 2000
const MONEY_MAX = 1_000_000_000_000

const id = z.string().max(64)
const words = z.string().max(TEXT_MAX)

/** A schema that reads a `T`. */
export type DynamicsReader<T> = z.ZodType<T>

const lead = id.meta({ description: "A lead.", "x-sim-source": "tables.lead" })
const opportunity = id.meta({ description: "An opportunity.", "x-sim-source": "tables.opportunity" })

const email = z.string().max(100).optional().meta({ description: "E-mail." })
const phone = z.string().max(50).optional().meta({ description: "Phone." })

/** The read body of `web-lead`. */
export interface DynamicsWebLeadBody {
    /** Who filled in the form. */
    readonly profileId: string
    /** What is asked about. */
    readonly subject?: string | undefined
    /** The company. */
    readonly company?: string | undefined
    /** What was written. */
    readonly description?: string | undefined
}

/** The body of `web-lead`. */
export const dynamicsWebLeadSchema: DynamicsReader<DynamicsWebLeadBody> = z.strictObject({
    profileId: id.meta({ description: "Who filled in the form.", "x-sim-source": "profiles" }),
    subject: words.optional().meta({ description: "What the person asks about; a sample when absent." }),
    company: words.optional().meta({ description: "The company written in the form." }),
    description: z.string().max(LONG_MAX).optional().meta({ description: "What the person wrote." }),
})

/** The read body of `lead-status`. */
export interface DynamicsLeadStatusBody {
    /** The lead. */
    readonly leadId: string
    /** The new status. */
    readonly status: "contacted" | "lost" | "cannot-contact" | "no-longer-interested" | "canceled"
}

/** The body of `lead-status`. */
export const dynamicsLeadStatusSchema: DynamicsReader<DynamicsLeadStatusBody> = z.strictObject({
    leadId: lead,
    status: z
        .enum(["contacted", "lost", "cannot-contact", "no-longer-interested", "canceled"])
        .meta({ description: "Contacted, or why the lead is disqualified." }),
})

/** The read body of `qualify`. */
export interface DynamicsQualifyBody {
    /** The lead. */
    readonly leadId: string
    /** Whether an opportunity is opened. */
    readonly opportunity?: boolean | undefined
}

/** The body of `qualify`. */
export const dynamicsQualifySchema: DynamicsReader<DynamicsQualifyBody> = z.strictObject({
    leadId: lead,
    opportunity: z.boolean().optional().meta({ description: "Also open an opportunity.", default: true }),
})

/** The read body of `contact`. */
export interface DynamicsContactBody {
    /** The contact. */
    readonly contactId?: string | undefined
    /** First name. */
    readonly firstname?: string | undefined
    /** Last name. */
    readonly lastname?: string | undefined
    /** E-mail. */
    readonly emailaddress1?: string | undefined
    /** Phone. */
    readonly telephone1?: string | undefined
    /** Job title. */
    readonly jobtitle?: string | undefined
    /** The account. */
    readonly accountId?: string | undefined
}

/** The body of `contact`. */
export const dynamicsContactSchema: DynamicsReader<DynamicsContactBody> = z.strictObject({
    contactId: id
        .optional()
        .meta({ description: "The contact to change; a new one when absent.", "x-sim-source": "tables.contact" }),
    firstname: z.string().max(50).optional().meta({ description: "First name." }),
    lastname: z.string().max(50).optional().meta({ description: "Last name; a new contact needs it." }),
    emailaddress1: email,
    telephone1: phone,
    jobtitle: z.string().max(100).optional().meta({ description: "Job title." }),
    accountId: id
        .optional()
        .meta({ description: "The company the person works for.", "x-sim-source": "tables.account" }),
})

/** The read body of `account`. */
export interface DynamicsAccountBody {
    /** The account. */
    readonly accountId?: string | undefined
    /** Company name. */
    readonly name?: string | undefined
    /** E-mail. */
    readonly emailaddress1?: string | undefined
    /** Phone. */
    readonly telephone1?: string | undefined
    /** City. */
    readonly address1_city?: string | undefined
}

/** The body of `account`. */
export const dynamicsAccountSchema: DynamicsReader<DynamicsAccountBody> = z.strictObject({
    accountId: id
        .optional()
        .meta({ description: "The account to change; a new one when absent.", "x-sim-source": "tables.account" }),
    name: z.string().max(160).optional().meta({ description: "Company name; a new account needs it." }),
    emailaddress1: email,
    telephone1: phone,
    address1_city: z.string().max(80).optional().meta({ description: "City." }),
})

/** The read body of `deal`. */
export interface DynamicsDealBody {
    /** The opportunity. */
    readonly opportunityId: string
    /** The stage. */
    readonly salesstage?: number | undefined
    /** Estimated value. */
    readonly estimatedvalue?: number | undefined
    /** Probability. */
    readonly closeprobability?: number | undefined
}

/** The body of `deal`. */
export const dynamicsDealSchema: DynamicsReader<DynamicsDealBody> = z.strictObject({
    opportunityId: opportunity,
    salesstage: z
        .number()
        .int()
        .min(0)
        .max(3)
        .optional()
        .meta({ description: "0 Qualify, 1 Develop, 2 Propose, 3 Close." }),
    estimatedvalue: z.number().min(0).max(MONEY_MAX).optional().meta({ description: "Estimated value." }),
    closeprobability: z.number().int().min(0).max(100).optional().meta({ description: "Probability, 0 to 100." }),
})

/** The read body of `close`. */
export interface DynamicsCloseBody {
    /** The opportunity. */
    readonly opportunityId: string
    /** How it closed. */
    readonly outcome: "won" | "canceled" | "out-sold"
    /** The value it closed at. */
    readonly actualvalue?: number | undefined
}

/** The body of `close`. */
export const dynamicsCloseSchema: DynamicsReader<DynamicsCloseBody> = z.strictObject({
    opportunityId: opportunity,
    outcome: z.enum(["won", "canceled", "out-sold"]).meta({ description: "Won, or lost as canceled or out-sold." }),
    actualvalue: z.number().min(0).max(MONEY_MAX).optional().meta({ description: "The value it closed at." }),
})

/** The read body of `delete`. */
export interface DynamicsDeleteBody {
    /** The lead. */
    readonly leadId?: string | undefined
    /** The contact. */
    readonly contactId?: string | undefined
    /** The account. */
    readonly accountId?: string | undefined
    /** The opportunity. */
    readonly opportunityId?: string | undefined
}

/** The body of `delete`. */
export const dynamicsDeleteSchema: DynamicsReader<DynamicsDeleteBody> = z.strictObject({
    leadId: id.optional().meta({ description: "A lead to delete.", "x-sim-source": "tables.lead" }),
    contactId: id.optional().meta({ description: "A contact to delete.", "x-sim-source": "tables.contact" }),
    accountId: id.optional().meta({ description: "An account to delete.", "x-sim-source": "tables.account" }),
    opportunityId: id
        .optional()
        .meta({ description: "An opportunity to delete.", "x-sim-source": "tables.opportunity" }),
})
