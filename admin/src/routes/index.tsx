import { createBrowserRouter } from 'react-router-dom';
import LandingPage from '../pages/LandingPage';
import AdminLayout from '../layouts/AdminLayout';
import Dashboard from '../pages/Dashboard';
import StudentList from '../pages/StudentList';
import StudentAdmission from '../pages/StudentAdmission';
import StudentDetails from '../pages/StudentDetails';
import AuthorizationRequests from '../pages/AuthorizationRequests';
import AuthorizationRequestDetail from '../pages/AuthorizationRequestDetail';
import Batches from '../pages/Batches';
import Broadcasts from '../pages/Broadcasts';
import StudyMaterials from '../pages/StudyMaterials';
import CreateAdmin from '../pages/CreateAdmin';
import ImportAdmissions from '../pages/ImportAdmissions';
import Settings from '../pages/Settings';
import LoginPage from '../pages/Login';
import NotFound from '../pages/NotFound';
import ErrorPage from '../pages/ErrorPage';

const router = createBrowserRouter([
  {
    path: '/',
    element: <LandingPage />,
    errorElement: <ErrorPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/admin',
    element: <AdminLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'students', element: <StudentList /> },
      { path: 'students/admit', element: <StudentAdmission /> },
      { path: 'students/import', element: <ImportAdmissions /> },
      { path: 'students/:id', element: <StudentDetails /> },
      { path: 'authorization-requests', element: <AuthorizationRequests /> },
      { path: 'authorization-requests/:id', element: <AuthorizationRequestDetail /> },
      { path: 'batches', element: <Batches /> },
      { path: 'broadcasts', element: <Broadcasts /> },
      { path: 'study-materials', element: <StudyMaterials /> },
      { path: 'create-admin', element: <CreateAdmin /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
  // Direct portal shortcuts for seamless navigation
  {
    path: '/',
    element: <AdminLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: 'dashboard', element: <Dashboard /> },
      { path: 'students', element: <StudentList /> },
      { path: 'students/admit', element: <StudentAdmission /> },
      { path: 'students/import', element: <ImportAdmissions /> },
      { path: 'students/:id', element: <StudentDetails /> },
      { path: 'authorization-requests', element: <AuthorizationRequests /> },
      { path: 'authorization-requests/:id', element: <AuthorizationRequestDetail /> },
      { path: 'batches', element: <Batches /> },
      { path: 'broadcasts', element: <Broadcasts /> },
      { path: 'study-materials', element: <StudyMaterials /> },
      { path: 'create-admin', element: <CreateAdmin /> },
      { path: 'settings', element: <Settings /> },
    ],
  },
  {
    path: '*',
    element: <NotFound />,
  },
]);

export default router;
