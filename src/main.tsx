import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { clearRetries, nextRetry, showStartupNotice, startupState } from '@utils/startupSettings';
import App from './App.tsx';
import { createBrowserRouter, RouterProvider, useParams } from 'react-router';

import Redirect from '@components/shared/Redirect/Redirect.tsx';
import { SIGN_UP_ENABLED } from '@utils/signUp';
import { NotFoundPage, RouteErrorPage } from '@pages/errors/ErrorPages.tsx';

import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs from 'dayjs';
import 'dayjs/locale/en-gb';

// European conventions: DD/MM/YYYY, weeks start on Monday.
dayjs.locale('en-gb');

import DashLayout from './layouts/dashboard.tsx';
// import WKTInputPage from '@pages/dashboard/services/Irrigation/WKTInput.tsx';
import AuthLayout from '@layouts/auth.tsx';

import FarmCalendarLayout from './layouts/services/FarmCalendarLayout.tsx';
import IrrigationManagementLayout from './layouts/services/IrrigationManagementLayout.tsx';
import PestAndDiseaseLayout from './layouts/services/PestAndDiseaseLayout.tsx';
import ReportingLayout from './layouts/services/ReportingLayout.tsx';
import WeatherDataLayout from './layouts/services/WeatherDataLayout.tsx';

/**
 * Pages load on demand: the first visit downloads only the shell and the page opened,
 * not every page, chart library, map and calendar at once.
 */
// A page is rebuilt when its :id changes. Detail pages load their item once when they open, so
// moving straight from one item's page to another's (e.g. with Back and Forward) would otherwise
// keep showing the first item while saving to the second. Pages without an id are unaffected.
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => {
    const Page = (await load()).default;
    const PageForId = () => {
        const { id } = useParams();
        return <Page key={id ?? ''} />;
    };
    return { Component: PageForId };
};

const router = createBrowserRouter([
    {
        Component: App,
        ErrorBoundary: RouteErrorPage,
        children: [
            {
                path: '/',
                Component: DashLayout,
                ErrorBoundary: RouteErrorPage,
                children: [
                    {
                        index: true,
                        element: <Redirect to="/today" />,
                    },
                    {
                        path: 'today',
                        lazy: page(() => import('@pages/dashboard/Today/TodayPage.tsx')),
                    },
                    {
                        path: 'menu',
                        lazy: page(() => import('@pages/dashboard/MenuPage/MenuPage.tsx')),
                    },
                    {
                        path: 'help',
                        lazy: page(() => import('@pages/dashboard/Help/HelpPage.tsx')),
                    },
                    {
                        path: 'feedback',
                        lazy: page(() => import('@pages/dashboard/Feedback/FeedbackPage.tsx')),
                    },
                    {
                        // Settings, Installation: platform admins only (the menu and the GateKeeper both check).
                        path: 'installation-settings',
                        lazy: page(() => import('@pages/dashboard/Settings/InstallationSettings.tsx')),
                    },
                    /** Farm calendar */
                    {
                        Component: FarmCalendarLayout,
                        children: [
                            {
                                path: 'farm-calendar',
                                lazy: page(() => import('@pages/dashboard/services/FarmCalendar/FarmCalendar.tsx')),
                            },
                            {
                                path: 'farm-calendar/register-activity',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/FarmCalendarActivities/RegisterActivity.tsx'),
                                ),
                            },
                            {
                                path: 'farm-calendar/edit-activity/:id',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/FarmCalendarActivities/EditActivity.tsx'),
                                ),
                            },
                            {
                                path: 'farm-calendar/activity-types',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/ActivityTypes/ActivityTypes.tsx'),
                                ),
                            },
                            {
                                path: 'farm-calendar/activity-types/add',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/ActivityTypes/AddActivityType.tsx'),
                                ),
                            },
                            {
                                path: 'farm-calendar/activity-types/edit/:id',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/ActivityTypes/EditActivityType.tsx'),
                                ),
                            },
                            {
                                path: 'farm-animals',
                                lazy: page(
                                    () => import('@pages/dashboard/services/FarmCalendar/FarmAnimals/FarmAnimals.tsx'),
                                ),
                            },
                            {
                                path: 'farm-animals/:id',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/FarmAnimals/EditFarmAnimal.tsx'),
                                ),
                            },
                            {
                                path: 'agricultural-machines',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/AgriculturalMachines/AgriculturalMachines.tsx'),
                                ),
                            },
                            {
                                path: 'agricultural-machines/:id',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/AgriculturalMachines/EditAgriculturalMachine.tsx'),
                                ),
                            },
                            {
                                path: 'farm-crops',
                                lazy: page(
                                    () => import('@pages/dashboard/services/FarmCalendar/FarmCrops/FarmCrops.tsx'),
                                ),
                            },
                            {
                                path: 'farm-crops/:id',
                                lazy: page(
                                    () => import('@pages/dashboard/services/FarmCalendar/FarmCrops/EditFarmCrop.tsx'),
                                ),
                            },
                            {
                                path: 'fertilizers',
                                lazy: page(
                                    () => import('@pages/dashboard/services/FarmCalendar/Fertilizers/Fertilizers.tsx'),
                                ),
                            },
                            {
                                path: 'fertilizers/:id',
                                lazy: page(
                                    () =>
                                        import('@pages/dashboard/services/FarmCalendar/Fertilizers/EditFertilizer.tsx'),
                                ),
                            },
                            {
                                path: 'pesticides',
                                lazy: page(
                                    () => import('@pages/dashboard/services/FarmCalendar/Pesticides/Pesticides.tsx'),
                                ),
                            },
                            {
                                path: 'pesticides/:id',
                                lazy: page(
                                    () => import('@pages/dashboard/services/FarmCalendar/Pesticides/EditPesticide.tsx'),
                                ),
                            },
                            {
                                path: 'farm-locations',
                                children: [
                                    {
                                        index: true,
                                        element: <Redirect to="/farm-locations/farms" />,
                                    },
                                    {
                                        path: 'farms',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/FarmLocations/Farms.tsx'),
                                        ),
                                    },
                                    {
                                        path: 'farm/:id',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/FarmLocations/Farm.tsx'),
                                        ),
                                    },
                                    {
                                        path: 'farm-parcels',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/FarmLocations/FarmParcels.tsx'),
                                        ),
                                    },
                                    {
                                        path: 'farm-parcel/:id',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/FarmLocations/FarmParcel.tsx'),
                                        ),
                                    },
                                ],
                            },
                        ],
                    },
                    /** End of Farm calendar */
                    {
                        Component: ReportingLayout,
                        children: [
                            {
                                path: 'reporting-service',
                                children: [
                                    {
                                        index: true,
                                        element: <Redirect to="/reporting-service/compost-operations" />,
                                    },
                                    {
                                        path: 'compost-operations',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/ReportingService/CompostOperations.tsx'),
                                        ),
                                    },
                                    {
                                        path: 'farm-animals',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/ReportingService/FarmAnimals.tsx'),
                                        ),
                                    },
                                    {
                                        path: 'irrigation-operations',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/ReportingService/IrrigationOperations.tsx'),
                                        ),
                                    },
                                    {
                                        path: 'field-notebook',
                                        lazy: page(
                                            () =>
                                                import('@pages/dashboard/services/FarmCalendar/ReportingService/FieldNotebook.tsx'),
                                        ),
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        Component: IrrigationManagementLayout,
                        children: [
                            {
                                path: 'eto-calculator',
                                lazy: page(() => import('@pages/dashboard/services/Irrigation/EToCalculator.tsx')),
                            },
                            {
                                path: 'upload-dataset',
                                lazy: page(() => import('@pages/dashboard/services/Irrigation/UploadDataset.tsx')),
                            },
                            {
                                path: 'soil-moisture-analysis',
                                lazy: page(
                                    () => import('@pages/dashboard/services/Irrigation/SoilMoistureAnalysis.tsx'),
                                ),
                            },
                            {
                                path: 'soil-types',
                                lazy: page(() => import('@pages/dashboard/services/Irrigation/SoilTypes.tsx')),
                            },
                            {
                                path: 'soil-types/:id',
                                lazy: page(() => import('@pages/dashboard/services/Irrigation/EditSoilType.tsx')),
                            },
                        ],
                    },
                    {
                        Component: PestAndDiseaseLayout,
                        children: [
                            {
                                path: 'pests',
                                lazy: page(() => import('@pages/dashboard/services/PestAndDisease/Pests.tsx')),
                            },
                            {
                                path: 'gdd',
                                lazy: page(
                                    () => import('@pages/dashboard/services/PestAndDisease/GrowingDegreeDays.tsx'),
                                ),
                            },
                            {
                                path: 'threat-models',
                                lazy: page(() => import('@pages/dashboard/services/PestAndDisease/ThreatModels.tsx')),
                            },
                            {
                                path: 'risk-forecast',
                                lazy: page(() => import('@pages/dashboard/services/PestAndDisease/RiskForecast.tsx')),
                            },
                        ],
                    },
                    {
                        Component: WeatherDataLayout,
                        children: [
                            {
                                path: 'weather-data',
                                lazy: page(() => import('@pages/dashboard/services/WeatherData/WeatherData.tsx')),
                            },
                        ],
                    },
                    /** Any other address inside the dashboard */
                    {
                        path: '*',
                        Component: NotFoundPage,
                    },
                ],
            },
            {
                path: '/',
                Component: AuthLayout,
                children: [
                    {
                        path: 'sign-in',
                        lazy: page(() => import('@pages/auth/SignIn/SignInPage.tsx')),
                    },
                    SIGN_UP_ENABLED
                        ? {
                              path: 'sign-up',
                              lazy: page(() => import('@pages/auth/SignUp/SignUpPage.tsx')),
                          }
                        : {
                              path: 'sign-up',
                              element: <Redirect to="/sign-in" />,
                          },
                    {
                        // Public: readable without signing in (shown where VITE_EVALUATION_NOTICE is on).
                        path: 'privacy',
                        lazy: page(() => import('@pages/privacy/PrivacyPage.tsx')),
                    },
                    {
                        path: 'session-refresh',
                        lazy: page(() => import('@pages/auth/TokenRefresh/TokenRefresh.tsx')),
                    },
                ],
            },
        ],
    },
]);

// Start only with a GateKeeper address; while the settings can't be loaded (e.g. during a deploy), wait and retry.
const container = document.getElementById('root')!;
const startup = startupState(window.env, import.meta.env.VITE_API_URL);
if (startup === 'ready') {
    clearRetries(sessionStorage);
    createRoot(container).render(
        <StrictMode>
            <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="en-gb">
                <RouterProvider router={router} />
            </LocalizationProvider>
        </StrictMode>,
    );
} else {
    showStartupNotice(container, startup, startup === 'waiting' ? nextRetry(sessionStorage) : 0);
}
