import { Stack, Typography } from "@mui/material";

/** Body of a delete confirmation: what else changes (if anything), then that it's final. */
const DeleteWarning = ({ consequence }: { consequence?: React.ReactNode }) => (
    <Stack spacing={1}>
        {consequence && <Typography>{consequence}</Typography>}
        <Typography>This can't be undone.</Typography>
    </Stack>
);

export default DeleteWarning;
