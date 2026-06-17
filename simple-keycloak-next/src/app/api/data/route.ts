import { NextResponse } from "next/server";

// Simulasi database di memori (untuk keperluan demo CRUD)
let tasks = [
  { id: 1, title: "Laporan Keuangan Q1", status: "Approved" },
  { id: 2, title: "Pengadaan Barang IT", status: "Pending" },
  { id: 3, title: "Audit Keamanan Sistem", status: "In Progress" },
];

let nextId = 4;

// Fungsi Dummy untuk membedah isi Token JWT
function decodeJWT(token: string) {
  try {
    const base64Payload = token.split('.')[1];
    // Decode base64
    const payloadBuffer = Buffer.from(base64Payload, 'base64');
    return JSON.parse(payloadBuffer.toString());
  } catch (e) {
    return null;
  }
}

// Helper function untuk cek token dan RBAC/Custom Claim
function checkAuth(request: Request, requiredRole?: string) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { valid: false, message: "Token tidak ditemukan atau format salah.", status: 401 };
  }

  const token = authHeader.split(" ")[1];
  const payload = decodeJWT(token);

  if (!payload) {
    return { valid: false, message: "Token rusak (Invalid JWT).", status: 401 };
  }

  // 1. Validasi Kedaluwarsa (Expiration)
  const now = Math.floor(Date.now() / 1000);
  if (payload.exp && now >= payload.exp) {
    return { valid: false, message: "Token sudah expired!", status: 401 };
  }

  // 2. Validasi RBAC (Role-Based Access Control)
  if (requiredRole) {
    const roles = payload.realm_access?.roles || [];
    if (!roles.includes(requiredRole)) {
      return { valid: false, message: `Dilarang masuk! Anda butuh jabatan: ${requiredRole}`, status: 403 };
    }
  }

  // 3. (Opsional) Validasi Custom Claim
  // Misalnya: Hanya user dari divisi IT yang boleh menghapus data
  // if (request.method === "DELETE" && payload.user_division !== "IT Engineering") {
  //   return { valid: false, message: "Dilarang! Hanya divisi IT yang boleh menghapus.", status: 403 };
  // }

  return { valid: true, payload };
}

// [GET] Mengambil Data
export async function GET(request: Request) {
  const auth = checkAuth(request);
  if (!auth.valid) {
    return NextResponse.json({ error: "Unauthorized", message: auth.message }, { status: auth.status });
  }

  return NextResponse.json({
    message: "Berhasil mengambil data",
    data: tasks
  });
}

// [POST] Menambah Data
export async function POST(request: Request) {
  // Hanya 'super-admin' yang boleh menambah data!
  const auth = checkAuth(request, "super-admin");
  if (!auth.valid) return NextResponse.json({ message: auth.message }, { status: auth.status });

  const body = await request.json();
  const newTask = {
    id: nextId++,
    title: body.title || "Tugas Baru Tanpa Judul",
    status: body.status || "Pending"
  };
  
  tasks.push(newTask);

  return NextResponse.json({
    message: "Berhasil menambahkan data",
    data: newTask
  }, { status: 201 });
}

// [PUT] Mengubah Data
export async function PUT(request: Request) {
  // Hanya 'super-admin' yang boleh mengubah data!
  const auth = checkAuth(request, "super-admin");
  if (!auth.valid) return NextResponse.json({ message: auth.message }, { status: auth.status });

  const body = await request.json();
  const index = tasks.findIndex(t => t.id === body.id);
  
  if (index === -1) {
    return NextResponse.json({ message: "Data tidak ditemukan" }, { status: 404 });
  }

  // Update data
  tasks[index] = { ...tasks[index], ...body };

  return NextResponse.json({
    message: "Berhasil mengubah data",
    data: tasks[index]
  });
}

// [DELETE] Menghapus Data
export async function DELETE(request: Request) {
  // Hanya 'super-admin' yang boleh menghapus data!
  const auth = checkAuth(request, "super-admin");
  if (!auth.valid) return NextResponse.json({ message: auth.message }, { status: auth.status });

  const body = await request.json();
  tasks = tasks.filter(t => t.id !== body.id);

  return NextResponse.json({
    message: "Berhasil menghapus data",
    data: { id: body.id }
  });
}
