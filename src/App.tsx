import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "./components/Toast";
import { CreateRoomPage } from "./pages/CreateRoomPage";
import { HomePage } from "./pages/HomePage";
import { JoinRoomPage } from "./pages/JoinRoomPage";

const AdminGamePage = lazy(() =>
  import("./pages/AdminGamePage").then((m) => ({ default: m.AdminGamePage }))
);
const PlayerGamePage = lazy(() =>
  import("./pages/PlayerGamePage").then((m) => ({ default: m.PlayerGamePage }))
);

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center text-sm text-slate-400">
      Loading Tambola...
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/create" element={<CreateRoomPage />} />
          <Route path="/join" element={<JoinRoomPage />} />
          <Route path="/admin/:roomCode" element={<AdminGamePage />} />
          <Route path="/play/:roomCode" element={<PlayerGamePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <ToastContainer />
    </BrowserRouter>
  );
}

export default App;
