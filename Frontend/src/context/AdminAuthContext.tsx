"use client";

// context/AdminAuthContext.tsx
import {createContext, useContext, useState, type ReactNode, useEffect} from "react";
import {useNavigate} from "react-router-dom";

interface AdminUser {
    _id: string;
    username: string;
    email: string;
    role: "admin" | "sub-admin";
    status: "active" | "inactive";
    createdAt: string;
    firstName: string;
    lastName: string;
}
interface AuthResponse {
    status: string;
    token?: string;
    data?: {
        user: AdminUser;
    };
    message?: string;
    error?: {
        message: string;
        code?: string;
    };
}

interface AdminAuthContextType {
    adminUser: AdminUser | null;
    login: (email: string, password: string) => Promise<boolean>;
    logout: () => void;
    isLoading: boolean; // For login button loading state
    isAuthLoading: boolean; // For initial authentication loading state
    hasPermission: (permission: string) => boolean;
    token: string | null;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(undefined);

export function useAdminAuth() {
    const context = useContext(AdminAuthContext);
    if (context === undefined) {
        throw new Error("useAdminAuth must be used within an AdminAuthProvider");
    }
    return context;
}

interface AdminAuthProviderProps {
    children: ReactNode;
}

export function AdminAuthProvider({children}: AdminAuthProviderProps) {
    const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
    const [isLoading, setIsLoading] = useState(false); // For login button
    const [isAuthLoading, setIsAuthLoading] = useState(true); // For initial auth check
    const [token, setToken] = useState<string | null>(null);
    const navigate = useNavigate();

    // Load user from localStorage on initial mount
    useEffect(() => {
        const storedUser = localStorage.getItem("adminUser");
        const storedToken = localStorage.getItem("adminToken");
        if (storedUser && storedToken) {
            setAdminUser(JSON.parse(storedUser));
            setToken(storedToken);
        }
        setIsAuthLoading(false); // Authentication check is complete
    }, []);

    // Simplified permission system - always return true for all permissions
    const hasPermission = (): boolean => {
        return true;
    };
    const handleAuthResponse = (response: Response): Promise<AuthResponse> => {
        if (!response.ok) {
            return response.json().then((data) => {
                throw new Error(data.message || data.error?.message || "Request failed");
            });
        }
        return response.json();
    };
    const login = async (email: string, password: string): Promise<boolean> => {
        setIsLoading(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/admin/login`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({
                    email,
                    password,
                }),
            });
            const data = await handleAuthResponse(response);
            if (!data.token || !data.data?.user) {
                throw new Error("Invalid Response from server");
            }

            setAdminUser(data.data.user);

            setToken(data.token);

            localStorage.setItem("adminUser", JSON.stringify(data.data.user));
            localStorage.setItem("adminToken", data.token);

            return true;
        } catch (error) {
            console.error("Admin login error:", error);
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        setAdminUser(null);
        setToken(null);
        localStorage.removeItem("adminUser");
        localStorage.removeItem("adminToken");
        navigate("/admin/login");
    };

    const value = {
        adminUser,
        login,
        logout,
        isLoading,
        isAuthLoading, // Export the new loading state
        hasPermission,
        token,
    };

    return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export default AdminAuthProvider;
