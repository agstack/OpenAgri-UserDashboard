import { AgriculturalMachine } from "@models/AgriculturalMachine";
import { maxLengthProblem, problemsOf, requiredProblem } from "@utils/formValidation";
import dayjs, { Dayjs } from "dayjs";

export interface AddAgriculturalMachineProps {
    onAction?: () => void;
}

/** The typed-in fields of the machine form. */
export interface MachineTextValues {
    name: string;
    description: string;
    manufacturer: string;
    model: string;
    seria_number: string;
}

export type MachineField = keyof MachineTextValues | 'purchaseDate' | 'parcel' | 'machineType';

export const EMPTY_MACHINE_TEXT: MachineTextValues = {
    name: '',
    description: '',
    manufacturer: '',
    model: '',
    seria_number: '',
};

export interface MachineBody {
    name: string;
    description: string;
    manufacturer: string;
    model: string;
    seria_number: string;
    status: number;
    purchase_date: string;
    hasAgriParcel: { '@id': string; '@type': 'Parcel' };
    /** Only sent to Farm Calendar versions that have machine types. */
    machine_type?: string;
}

/**
 * Limits mirror Farm Calendar: name at most 100 characters; manufacturer, model and serial number 255.
 * `machineType` is undefined when the Farm Calendar in use has no machine types (then it isn't asked).
 */
export const machineProblems = (v: MachineTextValues, purchaseDate: Dayjs | null, parcel: string, machineType?: string) => {
    const missing = problemsOf<MachineField>({
        machineType: machineType === undefined ? undefined : requiredProblem(machineType),
        name: requiredProblem(v.name),
        manufacturer: requiredProblem(v.manufacturer),
        model: requiredProblem(v.model),
        seria_number: requiredProblem(v.seria_number),
        parcel: requiredProblem(parcel),
        purchaseDate: purchaseDate ? undefined : requiredProblem(''),
    });
    const invalid = problemsOf<MachineField>({
        name: maxLengthProblem(v.name, 100),
        manufacturer: maxLengthProblem(v.manufacturer, 255),
        model: maxLengthProblem(v.model, 255),
        seria_number: maxLengthProblem(v.seria_number, 255),
        purchaseDate: !purchaseDate ? undefined
            : !purchaseDate.isValid() ? 'Enter a valid date.'
                : purchaseDate.isAfter(dayjs(), 'day') ? "Can't be later than today." : undefined,
    });
    return { missing, invalid, ok: !Object.keys(missing).length && !Object.keys(invalid).length };
};

/** Call only when machineProblems reports no problems. */
export const machineBody = (v: MachineTextValues, other: { purchaseDate: Dayjs; parcel: string; status: string; machineType?: string }): MachineBody => ({
    name: v.name.trim(),
    description: v.description.trim(),
    manufacturer: v.manufacturer.trim(),
    model: v.model.trim(),
    seria_number: v.seria_number.trim(),
    status: parseInt(other.status, 10),
    purchase_date: other.purchaseDate.format('YYYY-MM-DD'),
    hasAgriParcel: { '@id': `urn:farmcalendar:Parcel:${other.parcel}`, '@type': 'Parcel' },
    ...(other.machineType ? { machine_type: other.machineType } : {}),
});

export const machineTextFrom = (m: AgriculturalMachine): MachineTextValues => ({
    name: m.name ?? '',
    description: m.description ?? '',
    manufacturer: m.manufacturer ?? '',
    model: m.model ?? '',
    seria_number: m.seria_number ?? '',
});
