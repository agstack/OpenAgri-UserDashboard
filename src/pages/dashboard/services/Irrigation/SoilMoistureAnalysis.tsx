import { useState, useEffect } from 'react';
import LoadError from '@components/shared/LoadError/LoadError';
import SoilMoistureChart from '@components/charts/SoilMoistureChart';

import GenericSelect from '@components/shared/GenericSelect/GenericSelect';
import { SoilTypeModel } from '@models/SoilType';
import useFetch from '@hooks/useFetch';
import { DatasetResponse } from '@models/SoilMoisture';
import { Box, Button, Card, CardContent, Skeleton, Stack, Typography } from '@mui/material';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

import DeleteIcon from '@mui/icons-material/Delete';
import useDialog from '@hooks/useDialog';
import GenericDialog from '@components/shared/GenericDialog/GenericDialog';
import useSnackbar from '@hooks/useSnackbar';
import { ServiceContextType } from '@layouts/services/IrrigationManagementLayout';
import { useOutletContext } from 'react-router-dom';

dayjs.extend(utc);

const SoilMoistureAnalysisPage = () => {
    const { actions } = useOutletContext<ServiceContextType>();
    const canDelete = actions.includes('delete');

    const [selectedDataset, setSelectedDataset] = useState<string>('');
    const [selectedSoil, setSelectedSoil] = useState<string>('');

    const {
        fetchData: datapointsFetchData,
        loading: datapointsLoading,
        response: datapointsResponse,
        error: datapointsError,
    } = useFetch<DatasetResponse>(
        // Names are encoded: ones saved before the service checked them may hold characters such as "#" or "?".
        `proxy/irrigation/api/v1/dataset/${encodeURIComponent(selectedDataset)}/irrigation-datapoints/?formatting=JSON${selectedSoil && '&soil=' + encodeURIComponent(selectedSoil)}`,
        {
            method: 'GET',
        },
    );

    useEffect(() => {
        if (selectedDataset) {
            datapointsFetchData();
        }
    }, [selectedDataset]);

    useEffect(() => {
        if (selectedSoil) {
            if (selectedDataset) {
                datapointsFetchData();
            }
        }
    }, [selectedSoil]);

    const { showSnackbar } = useSnackbar();

    const { dialogProps, showDialog } = useDialog();

    const handleCloseDialog = () => {
        dialogProps.onClose();
    };

    const {
        fetchData: deleteFetchData,
        response: deleteResponse,
        error: deleteError,
    } = useFetch<unknown>(`proxy/irrigation/api/v1/dataset/${encodeURIComponent(selectedDataset)}/`, {
        method: 'DELETE',
    });

    const handleDelete = () => {
        deleteFetchData();
    };

    const [refreshKey, setRefreshKey] = useState(0);

    useEffect(() => {
        if (deleteResponse) {
            setSelectedDataset('');
            setRefreshKey((prev) => prev + 1);
            showSnackbar('success', 'Dataset deleted.');
        }
    }, [deleteResponse]);

    useEffect(() => {
        if (deleteError) {
            showSnackbar('error', `Couldn't delete the dataset. ${deleteError?.message ?? ''}`);
        }
    }, [deleteError]);

    const chartReady = !datapointsLoading && !!datapointsResponse && datapointsResponse.data_points.length > 0;

    return (
        <>
            <Card>
                <CardContent>
                    <Stack spacing={2}>
                        <Typography>
                            Choose a dataset to see its soil moisture readings. Choose a soil type to show that soil's
                            thresholds.
                        </Typography>
                        <Box
                            sx={{
                                display: 'grid',
                                gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 2fr) minmax(0, 1fr)' },
                                gap: 2,
                            }}
                        >
                            <GenericSelect<string>
                                key={refreshKey}
                                endpoint="proxy/irrigation/api/v1/dataset/"
                                label="Dataset"
                                selectedValue={selectedDataset}
                                setSelectedValue={setSelectedDataset}
                                getOptionLabel={(item) => item}
                                getOptionValue={(item) => item}
                            ></GenericSelect>
                            <GenericSelect<SoilTypeModel, SoilTypeModel[]>
                                endpoint="proxy/irrigation/api/v1/dataset/soil-types/"
                                method="GET"
                                label="Soil type"
                                selectedValue={selectedSoil}
                                setSelectedValue={setSelectedSoil}
                                getOptionLabel={(item) => {
                                    const t = item.soil_type.replace(/_/g, ' ');
                                    return t.charAt(0).toUpperCase() + t.slice(1);
                                }}
                                getOptionValue={(item) => item.id}
                            />
                        </Box>

                        {datapointsLoading && <Skeleton variant="rectangular" width={'100%'} height={380} />}

                        {!datapointsLoading && datapointsError && (
                            <LoadError
                                what="the soil moisture readings"
                                error={datapointsError}
                                onRetry={() => datapointsFetchData()}
                            />
                        )}

                        {!datapointsLoading && !datapointsResponse && !datapointsError && (
                            <Typography color="text.secondary">
                                Choose a dataset to load its soil moisture readings.
                            </Typography>
                        )}

                        {!datapointsLoading && datapointsResponse && !chartReady && !datapointsError && (
                            <Typography color="text.secondary">This dataset has no readings.</Typography>
                        )}

                        {selectedDataset && chartReady && datapointsResponse && (
                            <SoilMoistureChart data={datapointsResponse} soilChosen={Boolean(selectedSoil)} />
                        )}

                        {selectedDataset && canDelete && (
                            // Kept apart from the dataset picker so it is not pressed by accident.
                            <Box
                                sx={{
                                    display: 'flex',
                                    justifyContent: 'flex-end',
                                    pt: 1,
                                    borderTop: 1,
                                    borderColor: 'divider',
                                }}
                            >
                                <Button
                                    color="error"
                                    startIcon={<DeleteIcon />}
                                    onClick={() => {
                                        showDialog({
                                            title: `Delete dataset "${selectedDataset}"?`,
                                            variant: 'yes-no',
                                            children: <>All its readings will be removed. This can't be undone.</>,
                                        });
                                    }}
                                >
                                    Delete this dataset
                                </Button>
                            </Box>
                        )}
                    </Stack>
                </CardContent>
            </Card>
            <GenericDialog {...dialogProps} onClose={handleCloseDialog} onYes={handleDelete} />
        </>
    );
};

export default SoilMoistureAnalysisPage;
