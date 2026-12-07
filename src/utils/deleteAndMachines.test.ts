import { describe, expect, it } from 'vitest';
import { deleteConsequence, isDeletableThing } from './deleteConsequences';
import {
    DRONE_TYPE,
    MACHINE_TYPE_GROUPS,
    UNSPECIFIED_TYPE,
    groupMachineTypes,
    machineTypeExamples,
    machineTypeLabel,
} from './machineTypes';

describe('deleteConsequence', () => {
    it("counts a farm's parcels when known", () => {
        expect(deleteConsequence('farm', 0)).toBe('It has no parcels, so nothing else is deleted.');
        expect(deleteConsequence('farm', 1)).toContain('Its one parcel is deleted too');
        expect(deleteConsequence('farm', 1234)).toContain('Its 1,234 parcels are deleted too');
        expect(deleteConsequence('farm')).toContain('Its parcels are deleted too');
    });

    it('says what goes with each other kind of record, and what stays', () => {
        expect(deleteConsequence('parcel')).toContain('Every activity recorded on this parcel is deleted too');
        expect(deleteConsequence('crop')).toContain('Everything recorded for this crop is deleted too');
        for (const thing of ['animal', 'machine', 'fertiliser', 'pesticide'] as const) {
            expect(deleteConsequence(thing)).toContain('are kept');
        }
    });

    it('knows which list pages it can describe', () => {
        expect(isDeletableThing('pesticide')).toBe(true);
        expect(isDeletableThing('activity')).toBe(false);
    });
});

describe('machine types', () => {
    it("uses the dashboard's words, Farm Calendar's label for an unknown code, or the code made readable", () => {
        expect(machineTypeLabel('tractor')).toBe('Tractor');
        expect(machineTypeLabel(DRONE_TYPE)).toBe('Drone');
        expect(machineTypeLabel(UNSPECIFIED_TYPE)).toBe('Type not set');
        expect(machineTypeLabel('hop_picker', 'Hop picker (FC)')).toBe('Hop picker (FC)');
        expect(machineTypeLabel('hop_picker')).toBe('Hop picker');
        expect(machineTypeExamples('sprayer')).toContain('boom');
        expect(machineTypeExamples('hop_picker')).toBeUndefined();
    });

    it('has each code once', () => {
        const codes = MACHINE_TYPE_GROUPS.flatMap((g) => Object.keys(g.types));
        expect(new Set(codes).size).toBe(codes.length);
    });

    it('offers only the types Farm Calendar offers, under the headings, unknown ones before the last group', () => {
        const groups = groupMachineTypes([
            { value: 'tractor', display_name: 'Tractor' },
            { value: 'uav', display_name: 'UAV' },
            { value: 'other', display_name: 'Other' },
            { value: 'hop_picker', display_name: 'Hop picker' },
            { value: 'unspecified', display_name: 'Unspecified' },
        ]);
        expect(groups.map((g) => [g.heading, g.options.map((o) => o.value)])).toEqual([
            ['Tractors and vehicles', ['tractor']],
            ['Drones and robots', ['uav']],
            ['More types', ['hop_picker']],
            ['Compost and other', ['other']],
        ]);
        expect(groupMachineTypes([])).toEqual([]);
    });
});
