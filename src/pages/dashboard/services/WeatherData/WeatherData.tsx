import { Box, Tab, Tabs } from "@mui/material";
import { useState } from "react";

import WeatherForecast from "@components/dashboard/services/WeatherData/WeatherForecast";
import SprayForecast from "@components/dashboard/services/WeatherData/SprayForecast";
import UAVFlightsForecast from "@components/dashboard/services/WeatherData/UAVFlightsForecast";


function TabPanel({ children, value, index }: { children: React.ReactNode; value: number; index: number }) {
    return (
        <div hidden={value !== index}>
            {value === index && (
                <Box sx={{ marginTop: 4 }}>
                    {children}
                </Box>
            )}
        </div>
    );
}

const WeatherDataPage = () => {

    const [tab, setTab] = useState(0);
    const handleTabChange = (_: React.SyntheticEvent, newValue: number) => {
        setTab(newValue);
    };

    return (
        <>
            <Tabs value={tab} onChange={handleTabChange} variant="fullWidth">
                <Tab label="Forecast" />
                <Tab label="Spray window" />
                <Tab label="Drone flights" />
            </Tabs>
            <TabPanel value={tab} index={0}>
                <WeatherForecast />
            </TabPanel>
            <TabPanel value={tab} index={1}>
                <SprayForecast />
            </TabPanel>
            <TabPanel value={tab} index={2}>
                <UAVFlightsForecast />
            </TabPanel>
        </>
    )
}

export default WeatherDataPage;