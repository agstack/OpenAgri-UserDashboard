import { FormControl, FormControlLabel, FormHelperText, FormLabel, Radio, RadioGroup } from '@mui/material';

export type ReportFormat = 'pdf' | 'json';

/**
 * The format a report page downloads: the PDF the reporting service makes (the default), or the Farm
 * Calendar records the report is made from, as JSON, for other tools.
 */
const ReportFormatSelect = ({ value, onChange }: { value: ReportFormat; onChange: (format: ReportFormat) => void }) => (
    <FormControl>
        <FormLabel id="report-format">Format</FormLabel>
        <RadioGroup
            row
            aria-labelledby="report-format"
            name="report-format"
            value={value}
            onChange={(e) => onChange(e.target.value as ReportFormat)}
        >
            <FormControlLabel value="pdf" control={<Radio />} label="PDF" />
            <FormControlLabel value="json" control={<Radio />} label="JSON" />
        </RadioGroup>
        <FormHelperText sx={{ mx: 0 }}>
            {value === 'json'
                ? 'The Farm Calendar records the report is made from, as the API gives them, for other tools.'
                : 'The report as a document to read and print.'}
        </FormHelperText>
    </FormControl>
);

export default ReportFormatSelect;
