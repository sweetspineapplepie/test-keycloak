"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import { useKeycloak } from "@/providers/KeycloakProvider";
import { useAxiosAuth } from "@/hooks/useAxiosAuth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DashboardTask {
  id: number;
  title: string;
  status: string;
}

interface ApiResponse {
  message: string;
  data: DashboardTask[];
}

export default function Home() {
  const { logout, keycloak } = useKeycloak();
  const axiosAuth = useAxiosAuth();

  const [data, setData] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // RBAC: Cek apakah user memiliki realm role "super-admin"
  const isAdmin = keycloak?.hasRealmRole("super-admin") ?? false;

  // State untuk Countdown
  const [tokenTimeLeft, setTokenTimeLeft] = useState<number>(0);
  const [refreshTimeLeft, setRefreshTimeLeft] = useState<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      if (
        keycloak &&
        keycloak.tokenParsed?.exp &&
        keycloak.refreshTokenParsed?.exp
      ) {
        const now = Math.floor(Date.now() / 1000);
        setTokenTimeLeft(Math.max(0, keycloak.tokenParsed.exp - now));
        setRefreshTimeLeft(Math.max(0, keycloak.refreshTokenParsed.exp - now));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [keycloak]);

  const fetchDataWithToken = async () => {
    if (!keycloak) return;

    setIsLoading(true);
    setError(null);
    setData(null);

    try {
      // Fetch data dengan Axios Interceptor
      // Tidak perlu lagi repot menulis updateToken() atau pasang Headers di sini!
      // Semua logika "update token + attach Bearer" sudah di-handle oleh useAxiosAuth.
      const response = await axiosAuth.get<ApiResponse>("/api/data");

      // Akses datanya dari response.data bawaan Axios
      setData(response.data);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        // Jika error berasal dari API (misal 401 Unauthorized), tangkap pesannya
        setError(err.response?.data?.message || err.message);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError(String(err));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePost = async () => {
    try {
      await axiosAuth.post("/api/data", {
        title: `Tugas Baru Otomatis ${Math.floor(Math.random() * 1000)}`,
        status: "Pending",
      });
      fetchDataWithToken(); // Refresh data
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError("Gagal POST: " + (err.response?.data?.message || err.message));
      } else if (err instanceof Error) {
        setError("Gagal POST: " + err.message);
      }
    }
  };

  const handlePut = async (id: number, newTitle?: string) => {
    try {
      const payload: { id: number; title?: string; status?: string } = { id };
      if (newTitle) {
        payload.title = newTitle;
      } else {
        payload.status = "Approved"; // Default action jika klik Approve
      }

      await axiosAuth.put("/api/data", payload);
      fetchDataWithToken(); // Refresh data
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError("Gagal PUT: " + (err.response?.data?.message || err.message));
      } else if (err instanceof Error) {
        setError("Gagal PUT: " + err.message);
      }
    }
  };

  const handleEdit = (item: DashboardTask) => {
    // Meminta input user secara sederhana melalui browser prompt
    const newTitle = window.prompt("Ubah nama tugas:", item.title);

    // Jika user mengisi nama baru dan tidak membatalkannya
    if (
      newTitle !== null &&
      newTitle.trim() !== "" &&
      newTitle !== item.title
    ) {
      handlePut(item.id, newTitle);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await axiosAuth.delete("/api/data", { data: { id } });
      fetchDataWithToken(); // Refresh data
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          "Gagal DELETE: " + (err.response?.data?.message || err.message),
        );
      } else if (err instanceof Error) {
        setError("Gagal DELETE: " + err.message);
      }
    }
  };

  return (
    <main className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-between items-center bg-card p-6 rounded-lg shadow-sm border border-border">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Dark Dashboard (Second App)
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              Welcome back,{" "}
              {keycloak?.tokenParsed?.preferred_username || "User"}!
            </p>
          </div>
          <Button
            variant="destructive"
            onClick={logout}
            className="font-medium"
          >
            Logout
          </Button>
        </div>

        {/* Box Kuning Warning Countdown (Adapted for Dark Mode) */}
        <div className="bg-yellow-900/30 border-l-4 border-yellow-500 text-yellow-200 p-4 rounded-md shadow-sm flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-lg mb-1">
              Live Token Countdown Test
            </h3>
            <p className="text-sm">
              Pantau secara *real-time* kapan token Anda akan mati. Coba klik
              tombol &quot;Ambil Data&quot; sebelum Access Token habis, dan
              lihat waktunya mereset kembali!
            </p>
          </div>
          <div className="flex gap-4 text-center items-stretch">
            <div className="bg-card p-3 rounded shadow-sm border border-border min-w-[140px] flex flex-col justify-between">
              <div className="text-xs font-semibold text-muted-foreground uppercase whitespace-nowrap mb-1">
                Access Token
              </div>
              <div
                className={`text-3xl font-black ${tokenTimeLeft < 30 ? "text-red-500 animate-pulse" : "text-foreground"}`}
              >
                {tokenTimeLeft}s
              </div>
            </div>
            <div className="bg-card p-3 rounded shadow-sm border border-border min-w-[140px] flex flex-col justify-between">
              <div className="text-xs font-semibold text-muted-foreground uppercase whitespace-nowrap mb-1">
                Refresh Token
              </div>
              <div
                className={`text-3xl font-black ${refreshTimeLeft < 60 ? "text-red-500 animate-pulse" : "text-foreground"}`}
              >
                {refreshTimeLeft}s
              </div>
            </div>
          </div>
        </div>

        {/* Demo Fetch API */}
        <Card className="shadow-sm border-border border-l-4 border-l-blue-500">
          <CardHeader>
            <CardTitle className="text-xl">
              Demo API Fetch dengan Token
            </CardTitle>
            <CardDescription>
              Klik tombol di bawah ini untuk mensimulasikan pengambilan data
              rahasia dari Backend. Kode di belakang tombol ini sudah
              menggunakan{" "}
              <code className="bg-muted px-1 py-0.5 rounded text-foreground">
                updateToken(30)
              </code>
              .
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Button onClick={fetchDataWithToken} disabled={isLoading}>
                {isLoading ? "Memproses..." : "Ambil Data"}
              </Button>
              {data && isAdmin && (
                <Button variant="secondary" onClick={handlePost}>
                  + Tambah Data
                </Button>
              )}
            </div>

            {error && (
              <div className="p-4 bg-destructive/20 text-red-400 rounded-md text-sm border border-destructive/50">
                <strong>Error:</strong> {error}
              </div>
            )}

            {data && (
              <div className="p-4 bg-green-900/20 text-green-400 rounded-md text-sm border border-green-900/50">
                <p className="font-bold mb-4 text-green-300">{data.message}</p>
                <div className="rounded-md border bg-card overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead className="w-[100px]">ID</TableHead>
                        <TableHead>Nama Tugas</TableHead>
                        <TableHead className="text-center">Status</TableHead>
                        {isAdmin && (
                          <TableHead className="text-right">Aksi</TableHead>
                        )}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.data.map((item: DashboardTask) => (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium text-foreground">
                            {item.id}
                          </TableCell>
                          <TableCell className="text-foreground">
                            {item.title}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold 
                              ${
                                item.status === "Approved"
                                  ? "bg-green-900/50 text-green-300"
                                  : item.status === "Pending"
                                    ? "bg-yellow-900/50 text-yellow-300"
                                    : "bg-blue-900/50 text-blue-300"
                              }`}
                            >
                              {item.status}
                            </span>
                          </TableCell>
                          {isAdmin && (
                            <TableCell className="text-right space-x-2 min-w-[250px]">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handlePut(item.id)}
                                disabled={item.status === "Approved"}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => handleEdit(item)}
                              >
                                Edit Nama
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDelete(item.id)}
                              >
                                Hapus
                              </Button>
                            </TableCell>
                          )}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border">
          <CardHeader>
            <CardTitle className="text-xl">Authentication Details</CardTitle>
            <CardDescription>
              Information retrieved from your Keycloak session.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                User Profile (Decoded Token)
              </h3>
              <pre className="bg-muted/50 p-4 rounded-md text-xs overflow-auto text-muted-foreground border border-border">
                {JSON.stringify(keycloak?.tokenParsed, null, 2)}
              </pre>
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-2">
                Raw Access Token
              </h3>
              <div className="bg-muted/50 p-4 rounded-md text-xs break-all text-muted-foreground border border-border">
                {keycloak?.token}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
