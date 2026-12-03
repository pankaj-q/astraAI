import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../utils/firebase.js";
import api from "../utils/axios.js";
import { useDispatch, useSelector } from "react-redux";
import { setUserData } from "./redux/userSlice.js";
import SideArea from "../components/sideArea.jsx";
import ChatArea from "../components/chatArea.jsx";
import ArtifactArea from "../components/ArtifactArea.jsx";
import BillingDrawer from "../components/BillingDrawer.jsx";
import { useCallback, useState } from "react";


function Home() {
  const { userData } = useSelector(state => state.user);
  const dispatch = useDispatch();
  const [artifact, setArtifact] = useState(null);
  const [artifactCollapsed, setArtifactCollapsed] = useState(false);
  const [showBilling, setShowBilling] = useState(false);

  const handleArtifactCollapsed = useCallback((collapsed) => {
    setArtifactCollapsed(collapsed);
  }, []);

  const handleLogin = async (token) => {
    try {
      const { data } = await api.post("/api/auth/login", { token });
      dispatch(setUserData(data.user ?? data));
      console.log("login response", data);
    } catch (error) {
      console.error("Login failed:", error);
    }
  }

  const googleLogin = async () => {
    try {
      const data = await signInWithPopup(auth, googleProvider);

      const token = await data.user.getIdToken();

      console.log("Firebase Token:", token);

      await handleLogin(token);
      console.log(data);
    } catch (error) {
      console.error("Google Login Error:", error);
    }
  }

  return (
    <div className="h-screen flex bg-[var(--bg)] text-[var(--ink)] dark:bg-[var(--bg)] dark:text-[var(--ink)] overflow-hidden">
      <SideArea onOpenBilling={() => setShowBilling(true)} />
      
      {/* Main content area - full width, relative for artifact positioning */}
      <main className="flex-1 flex flex-col relative">
        {/* Chat area - full width, leaves room for the collapsed artifact rail */}
        <div
          className={`flex-1 flex flex-col min-w-0 overflow-hidden transition-[padding] duration-300 ease-in-out ${
            artifact && artifactCollapsed ? "md:pr-12" : ""
          }`}
        >
          <ChatArea onArtifact={setArtifact} />
        </div>
        
        {/* Artifact Panel - fixed on right side, aligned with chat content */}
        <ArtifactArea
          key={artifact?.id ?? artifact?.title ?? "artifact"}
          artifact={artifact}
          onCollapsedChange={handleArtifactCollapsed}
        />
      </main>

      <BillingDrawer open={showBilling} onClose={() => setShowBilling(false)} />
      
      {!userData && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/60 backdrop-blur">
          <h1 className="font-serif text-balance text-2xl font-normal text-white">Welcome to Astra</h1>
          <p className="text-gray-300">Please login to continue with Google</p>
          <button
            className="w-full max-w-sm flex items-center justify-center gap-3 rounded-xl px-6 py-3 text-sm font-medium text-gray-900 bg-white hover:bg-gray-100 transition-all duration-100 cursor-pointer"
            onClick={googleLogin}
          >
            Continue with Google
          </button>
        </div>
      )}
    </div>
  );
}

export default Home;