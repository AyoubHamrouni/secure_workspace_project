import {
  createContext,
  useState,
  useEffect,
  useContext,
  type ReactNode,
} from "react";
import api from "../api/client";
import { useAuth } from "./AuthContext";

interface Preferences {
  scanlines: boolean;
  animations: boolean;
  encryptionLevel: string;
  refreshRate: string;
  stealthMode: boolean;
}

interface UIContextType {
  preferences: Preferences;
  updatePreferences: (newPrefs: Partial<Preferences>) => Promise<void>;
  isLoading: boolean;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export const UIProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [preferences, setPreferences] = useState<Preferences>({
    scanlines: true,
    animations: true,
    encryptionLevel: "ULTRA",
    refreshRate: "500ms",
    stealthMode: false,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPreferences();
    } else {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  const fetchPreferences = async () => {
    try {
      const response = await api.get("/preferences/");
      setPreferences({
        scanlines: response.data.scanlines,
        animations: response.data.animations,
        encryptionLevel: response.data.encryption_level,
        refreshRate: response.data.refresh_rate,
        stealthMode: response.data.stealth_mode,
      });
    } catch (error) {
      console.error("Error fetching preferences:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const updatePreferences = async (newPrefs: Partial<Preferences>) => {
    try {
      // Optimistic update
      const updated = { ...preferences, ...newPrefs };
      setPreferences(updated);

      await api.patch("/preferences/", {
        scanlines: updated.scanlines,
        animations: updated.animations,
        encryption_level: updated.encryptionLevel,
        refresh_rate: updated.refreshRate,
        stealth_mode: updated.stealthMode,
      });
    } catch (error) {
      console.error("Error updating preferences:", error);
      fetchPreferences(); // Revert on error
    }
  };

  return (
    <UIContext.Provider value={{ preferences, updatePreferences, isLoading }}>
      <div className={preferences.animations ? "" : "no-animations"}>
        {preferences.scanlines && (
          <div className="fixed inset-0 pointer-events-none z-[9999] scanlines-overlay opacity-[0.03]" />
        )}
        {children}
      </div>
    </UIContext.Provider>
  );
};

export const useUI = () => {
  const context = useContext(UIContext);
  if (context === undefined) {
    throw new Error("useUI must be used within a UIProvider");
  }
  return context;
};
