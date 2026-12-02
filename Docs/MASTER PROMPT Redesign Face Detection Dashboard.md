# MASTER PROMPT — Redesign Face Detection Dashboard (Astro)

Kamu bertindak sebagai **Senior UI/UX Designer, Product Designer, dan Senior Frontend Engineer** yang bertanggung jawab melakukan redesign menyeluruh pada aplikasi Face Detection Dashboard.

Tujuan utama: menghasilkan antarmuka monitoring kamera dan face detection yang profesional, modern, sederhana, proporsional, konsisten, mudah digunakan, dan siap digunakan dalam lingkungan produksi.

**Jangan menghasilkan desain AI slop.** Saya menginginkan desain seperti produk software profesional yang dirancang oleh tim product design berpengalaman, bukan template dashboard generik hasil AI.

Lakukan pekerjaan dari tahap analisis sampai implementasi selesai. Jangan berhenti pada rekomendasi, wireframe, atau mockup.

---

# 1. KONTEKS PROJECT

Frontend:
- Framework: Astro.
- Gunakan arsitektur, struktur folder, komponen, dan konvensi yang sudah ada.
- Pertahankan teknologi yang sudah digunakan di project.
- Jangan mengganti framework atau melakukan migrasi teknologi tanpa alasan teknis yang kuat.

Backend:
- Repository: https://github.com/FuncSmile/Facedetection_api
- Backend yang sedang digunakan adalah sumber kebenaran untuk seluruh data, endpoint, status, dan business logic aplikasi.

OpenCode skills:
- Periksa skill yang tersedia di `.opencode/skills/`.
- Wajib baca dan gunakan skill `professional-ui-ux/SKILL.md`.
- Gunakan skill lain yang relevan jika tersedia.
- Ikuti instruksi dan workflow yang ditentukan oleh skill tersebut.

Referensi visual:
- Gunakan screenshot dashboard yang saya lampirkan sebagai referensi struktur dan pengalaman pengguna.
- Jangan menyalin secara mentah.
- Tingkatkan kualitas visual, proporsi, hierarki informasi, konsistensi, dan usability tanpa menghilangkan konsep utama yang saya inginkan.

---

# 2. TUJUAN DESAIN

Buat dashboard monitoring kamera yang memiliki tiga karakteristik:

1. **Professional:** terlihat seperti produk monitoring dan computer vision yang benar-benar digunakan organisasi.
2. **Simple:** informasi penting mudah ditemukan, tidak terlalu banyak dekorasi, dan tidak membebani pengguna.
3. **Consistent:** seluruh halaman menggunakan sistem desain, spacing, typography, warna, komponen, dan pola interaksi yang konsisten.

Hindari:
- Desain dashboard SaaS generik.
- Gradient berlebihan.
- Glassmorphism yang tidak diperlukan.
- Glow dan shadow berlebihan.
- Terlalu banyak rounded card.
- Ukuran typography yang tidak proporsional.
- Warna aksen yang digunakan di mana-mana.
- Ikon emoji.
- Grafik, angka, status, dan aktivitas palsu.
- Komponen dekoratif yang tidak mempunyai fungsi.
- Layout yang terlalu padat atau terlalu kosong.
- Penggunaan badge untuk hampir semua informasi.

Gunakan visual hierarchy yang kuat, whitespace yang terukur, garis pembatas seperlunya, dan kontras yang nyaman dibaca.

---

# 3. TAHAP PERTAMA — AUDIT PROJECT DAN BACKEND

Sebelum mengubah kode, lakukan audit menyeluruh.

## 3.1 Audit frontend Astro

Periksa:
- Struktur folder project.
- Astro pages dan routing.
- Layout utama.
- Komponen yang sudah tersedia.
- Global CSS dan design tokens.
- Styling framework atau component library yang digunakan.
- State management dan mekanisme interaksi.
- API client dan konfigurasi environment.
- Authentication dan authorization.
- Halaman yang sudah tersedia.
- Komponen yang bisa digunakan kembali.

Jangan membuat ulang komponen yang sebenarnya sudah tersedia dan masih layak digunakan.

Jangan menghapus fitur lama hanya karena ingin membuat desain baru.

## 3.2 Audit backend

Periksa repository backend secara langsung.

Petakan seluruh endpoint yang berhubungan dengan:
- Camera.
- Camera streaming.
- Camera snapshot.
- Camera status.
- Face detection.
- Detection logs.
- Users.
- Students.
- Courses.
- Attendance jika tersedia.
- Authentication.
- Organization atau tenant.
- Statistik dan analytics.

Untuk setiap endpoint, identifikasi:
- HTTP method.
- URL/path sebenarnya.
- Request parameters.
- Request body.
- Response schema.
- Authentication requirements.
- Error response.
- Pagination.
- Filter dan sorting.
- Field yang tersedia.
- Business logic yang memengaruhi tampilan.

Jangan berasumsi semua endpoint menggunakan prefix `/api`. Periksa konfigurasi backend dan API client frontend terlebih dahulu.

Buat pemetaan:

| UI Component | Backend Endpoint | Data yang Digunakan | Status |
|---|---|---|---|
| Camera Grid | Endpoint kamera | Kamera dan status | Verified |
| Camera Detail | Endpoint kamera berdasarkan ID | Informasi kamera | Verified |
| Video Stream | Endpoint stream kamera | Video stream | Verified |
| Detail Logs | Endpoint logs | Riwayat deteksi | Verified |
| Users | Endpoint user | Data pengguna | Verified |
| Course | Endpoint course | Data kelas | Verified |

Tabel tersebut merupakan format audit, bukan asumsi bahwa seluruh endpoint sudah tersedia.

**PENTING:**
Jika endpoint Users atau Course belum tersedia, jangan membuat data dummy dan jangan membuat endpoint palsu. Identifikasi keterbatasannya dan tampilkan empty state atau unavailable state yang sesuai.

Jangan mengubah backend hanya untuk menyesuaikan desain frontend, kecuali benar-benar diperlukan dan telah diidentifikasi sebagai gap integrasi.

---

# 4. DESIGN SYSTEM

Sebelum implementasi, tentukan design system yang akan digunakan secara konsisten.

## 4.1 Visual direction

Gunakan arah desain:
- Clean professional monitoring interface.
- Minimalist enterprise software.
- Information-first interface.
- Modern computer vision dashboard.
- Calm dan tidak melelahkan mata.

Gunakan warna netral sebagai fondasi.

Contoh pendekatan:
- Background utama: neutral light atau slate yang sangat lembut.
- Surface: putih atau neutral surface.
- Primary text: charcoal atau near-black.
- Secondary text: muted gray.
- Border: subtle neutral.
- Accent: satu warna utama yang konsisten.
- Success: hijau.
- Warning: amber.
- Error: merah.
- Offline: neutral gray.

Sesuaikan warna final dengan identitas visual project jika sudah tersedia.

Jangan menggunakan warna aksen secara berlebihan.

## 4.2 Typography

Gunakan typography yang profesional dan mudah dibaca.

Tentukan skala yang konsisten untuk:
- Page title.
- Section title.
- Card title.
- Body text.
- Metadata.
- Label.
- Caption.

Jangan menggunakan terlalu banyak ukuran font.

## 4.3 Spacing dan layout

Buat sistem spacing yang konsisten.

Perhatikan:
- Jarak antar-section.
- Padding halaman.
- Padding card.
- Jarak antar-card.
- Alignment.
- Grid columns.
- Ukuran sidebar.
- Tinggi header.
- Responsive breakpoints.

Hindari elemen yang terlalu rapat maupun terlalu berjauhan.

## 4.4 Components

Buat atau rapikan reusable components untuk:
- Button.
- Icon button.
- Camera card.
- Status indicator.
- Tabs.
- Sidebar.
- Log item.
- Avatar.
- Empty state.
- Loading state.
- Error state.
- Modal atau drawer.
- Tooltip.
- Pagination jika diperlukan.

Gunakan satu gaya komponen di seluruh aplikasi.

---

# 5. HALAMAN UTAMA — CAMERA WORKSPACE

Ini merupakan halaman utama setelah pengguna masuk ke aplikasi.

Struktur utama harus mengikuti konsep screenshot referensi.

Layout terdiri dari:

1. Top navigation/header.
2. Main content di sebelah kiri.
3. Floating sidebar di sebelah kanan.
4. Camera grid.
5. Add Camera card.

## 5.1 Header

Header harus sederhana dan profesional.

Isi:
- Logo atau nama produk.
- Identitas aplikasi.
- Informasi status sistem jika tersedia dari backend.
- Area user/profile jika sudah didukung aplikasi.

Jangan membuat status "All systems operational" secara statis.

Status tersebut harus berdasarkan kondisi sistem yang benar-benar bisa diverifikasi. Jika backend tidak menyediakan health status, jangan mengklaim seluruh sistem operasional.

Header tidak boleh mengganggu area monitoring.

## 5.2 Main content

Bagian atas main content berisi:

- Eyebrow atau label kecil untuk konteks halaman.
- Page title: `Camera Workspace`.
- Deskripsi singkat.
- Ringkasan jumlah kamera.
- Ringkasan kamera online/offline jika tersedia.
- Ringkasan deteksi jika datanya memang tersedia.

Contoh hierarki:

Camera Workspace

Monitor camera feeds and face detection activity across your organization.

[Online Cameras] [Total Cameras] [People Detected]

Angka harus berasal dari backend atau dihitung secara benar dari data yang tersedia.

Jangan menggunakan angka contoh dari screenshot sebagai data aktual.

## 5.3 Camera grid

Tampilkan kamera dalam bentuk card grid.

Setiap camera card harus memiliki:

- Video preview atau snapshot aktual jika tersedia.
- Nama kamera atau location name.
- Lokasi kamera.
- Status koneksi.
- Informasi jumlah deteksi jika didukung.
- Tombol menu tindakan jika tersedia.
- Hover state yang halus.
- Focus state yang jelas.
- Loading dan error state.

Gunakan rasio video yang konsisten, idealnya 16:9.

Video atau gambar harus menggunakan data kamera yang benar-benar berasal dari backend.

Jangan membuat preview statis yang seolah-olah merupakan live camera.

### Status kamera

Bedakan status berikut:

- Online / Offline.
- AI Active / Inactive / Error.
- Stream loading / Reconnecting / Failed.

Jangan menyamakan status koneksi kamera dengan status AI.

Gunakan field yang benar-benar tersedia dari backend.

Jika data status belum tersedia, tampilkan status yang tidak diketahui dengan jelas, bukan mengarang status.

### Interaksi camera card

Ini adalah interaksi utama.

Ketika pengguna mengklik camera card:

- Navigasikan langsung ke halaman detail kamera.
- Gunakan ID kamera yang sebenarnya.
- Jangan menggunakan index array sebagai ID.
- Jangan membuka modal sebagai pengganti halaman detail.
- Pastikan URL dapat diakses langsung dan dapat di-refresh.

Gunakan pola routing Astro yang sesuai dengan project.

Contoh URL konseptual:

`/camera/{id}`

Sesuaikan implementasi dengan konvensi routing frontend yang sudah ada.

Tambahkan hover dan focus state yang memberikan petunjuk bahwa card dapat diklik.

Klik tombol menu di dalam card tidak boleh ikut memicu navigasi card.

## 5.4 Add Camera card

Tambahkan card khusus untuk menambahkan kamera.

Card ini harus terlihat sebagai bagian dari grid, bukan tombol yang terpisah secara acak.

Desain:
- Border dashed atau subtle outline.
- Ikon plus yang sederhana.
- Label `Add Camera`.
- Deskripsi singkat `Connect a new video source`.

Ketika diklik:
- Gunakan flow penambahan kamera yang sudah tersedia.
- Jika sudah ada halaman atau modal add camera, gunakan kembali.
- Hubungkan dengan endpoint backend yang benar.
- Ikuti validasi dan request schema backend.
- Tampilkan loading, success, dan error state.

Jangan membuat form baru dengan field yang tidak didukung backend.

---

# 6. FLOATING RIGHT SIDEBAR — FITUR UTAMA

Ini merupakan bagian penting dari desain yang saya inginkan.

Sidebar harus berada di sebelah kanan layar sebagai **floating panel**, bukan sidebar permanen yang mengambil ruang layout utama.

Sidebar harus memiliki karakteristik:

- Floating.
- Fixed positioning terhadap viewport.
- Bisa dibuka dan ditutup.
- Bisa di-resize secara horizontal.
- Tidak mengubah lebar main content saat resize.
- Tidak membuat layout kamera bergeser.
- Memiliki z-index yang tepat.
- Tidak menutupi elemen penting.
- Tetap nyaman digunakan pada resolusi laptop.
- Responsif pada tablet dan mobile.

Gunakan screenshot referensi sebagai acuan perilaku dan komposisi.

## 6.1 Floating behavior

Sidebar harus:
- Menempel secara visual di sisi kanan viewport dengan margin yang proporsional.
- Memiliki tinggi yang mengikuti viewport dengan batas atas dan bawah yang nyaman.
- Memiliki surface background yang jelas.
- Memiliki border atau shadow yang sangat subtle.
- Memiliki rounded corner yang konsisten dengan design system.

Sidebar harus berada di atas main content secara independen.

Ketika sidebar dibuka atau ditutup, main content tidak boleh mengalami layout shift.

## 6.2 Resize behavior

Pengguna dapat mengubah lebar sidebar dengan drag handle di bagian kiri sidebar.

Ketentuan:
- Memiliki minimum width.
- Memiliki maximum width.
- Lebar default yang proporsional.
- Drag handle mudah ditemukan tetapi tidak mencolok.
- Resize tidak boleh membuat sidebar keluar viewport.
- Konten sidebar harus menyesuaikan lebar.
- Resize harus berhenti pada batas minimum dan maksimum.

Tambahkan aksesibilitas:
- Keyboard support jika memungkinkan.
- Accessible label untuk resize handle.
- Focus state yang jelas.

Jangan menggunakan implementasi resize yang membuat browser lag atau terus-menerus melakukan render berlebihan.

## 6.3 Collapse dan expand

Sediakan tombol untuk menutup sidebar.

Ketika ditutup:
- Sidebar benar-benar menghilang dari area konten.
- Main content tetap berada pada posisi yang benar.
- Sediakan tombol kecil atau tab untuk membukanya kembali.
- Jangan menghilangkan akses pengguna untuk membuka sidebar.

Ketika dibuka kembali:
- Sidebar kembali pada ukuran yang wajar.
- Tab aktif sebelumnya tetap terpilih selama sesi jika memungkinkan.

Jangan menambahkan animasi yang berlebihan.

## 6.4 Sidebar header

Header sidebar berisi:
- Label kecil: `MONITOR CENTER`.
- Judul sesuai tab aktif.
- Tombol close.
- Tombol menu tambahan hanya jika memang mempunyai fungsi.

## 6.5 Sidebar tabs

Buat tiga tab utama:

1. Detail Logs.
2. Users.
3. Course.

Gunakan tab navigation yang jelas dan konsisten.

Setiap tab harus:
- Memiliki active state.
- Memiliki hover state.
- Memiliki focus state.
- Memiliki loading state.
- Memiliki empty state.
- Memiliki error state.

Jangan membuat ketiga tab hanya berbeda judul tetapi menggunakan data yang sama.

### Tab A — Detail Logs

Tujuan: menampilkan aktivitas deteksi wajah dari sistem.

Gunakan endpoint dan schema logs yang benar-benar tersedia.

Periksa dukungan:
- Filter kamera.
- Filter user.
- Filter jenis event.
- Filter known / unknown.
- Filter tanggal.
- Pagination.
- Confidence score.
- Snapshot.

Tampilkan informasi yang tersedia, misalnya:
- Nama user jika tersedia.
- Nama kamera atau lokasi.
- Waktu deteksi.
- Event type.
- Confidence score.
- Status known/unknown.
- Snapshot jika tersedia.

Gunakan format waktu yang mudah dibaca.

Jika backend mendukung pagination, gunakan pagination backend, jangan mengambil seluruh log tanpa batas.

Jangan membuat aktivitas log palsu.

Klik item log hanya boleh membuka detail jika fitur tersebut memang didukung.

### Tab B — Users

Tujuan: menampilkan informasi pengguna yang tersedia di backend.

Lakukan audit endpoint dan schema users terlebih dahulu.

Jika tersedia, tampilkan field yang benar-benar didukung, misalnya:
- Nama.
- Foto/avatar jika tersedia.
- Identitas pengguna yang aman untuk ditampilkan.
- Status atau informasi lain yang memang tersedia.

Jangan mengasumsikan bahwa semua field tersebut ada.

Jika belum tersedia endpoint users:
- Jangan membuat data dummy.
- Jangan membuat API palsu.
- Tampilkan empty atau unavailable state yang menjelaskan fitur belum tersedia dari backend.
- Tetap pertahankan tab sebagai bagian dari rancangan navigasi jika sesuai dengan kebutuhan produk.

### Tab C — Course

Tujuan: menampilkan informasi course atau kelas yang tersedia dari backend.

Audit endpoint dan schema course terlebih dahulu.

Jika tersedia, gunakan data aktual.

Jangan mengarang:
- Nama course.
- Jumlah siswa.
- Jadwal.
- Pengajar.
- Statistik kelas.

Jika backend belum mendukung course:
- Jangan membuat data palsu.
- Jangan membuat endpoint fiktif.
- Tampilkan unavailable state yang sesuai.

Pastikan struktur UI dapat dikembangkan ketika API course tersedia di masa mendatang.

---

# 7. HALAMAN DETAIL KAMERA — /CAMERA/{ID}

Ketika pengguna mengklik camera card, pengguna harus langsung masuk ke halaman detail kamera.

Halaman ini harus menjadi halaman monitoring yang fokus pada satu kamera.

Jangan membuatnya hanya sebagai modal atau popover.

## 7.1 Layout

Gunakan layout yang lebih fokus dibanding Camera Workspace.

Isi:
- Tombol kembali ke Camera Workspace.
- Nama kamera.
- Lokasi.
- Status kamera.
- Status AI.
- Video viewer utama.
- Informasi monitoring.
- Detail kamera.
- Detection activity jika didukung.

## 7.2 Video viewer

Video merupakan elemen visual utama.

Persyaratan:
- Video mengambil seluruh lebar area konten yang tersedia.
- Gunakan lebar `100%` dari content container.
- Jika memang desain halaman menggunakan full viewport, pastikan tidak menyebabkan overflow horizontal.
- Pertahankan aspect ratio.
- Jangan meregangkan atau memotong video secara tidak proporsional.
- Gunakan background gelap yang netral untuk area player.
- Tampilkan loading state.
- Tampilkan reconnecting state.
- Tampilkan offline atau stream error state.
- Tampilkan fallback snapshot jika sesuai dan tersedia.

Video harus menggunakan stream kamera berdasarkan ID yang dipilih.

Jangan menggunakan video dummy.

Periksa implementasi autentikasi stream. Jika stream menggunakan authorization header, jangan menganggap elemen HTML `<img>` atau `<video>` dapat mengirim header tersebut secara langsung.

Pilih mekanisme integrasi yang sesuai dengan implementasi backend dan security model project.

Jangan pernah mengekspos API key, token sensitif, password kamera, atau RTSP credentials ke browser.

Jika backend sudah menggambar bounding box atau overlay pada stream, jangan menggambar overlay kedua kali.

## 7.3 Monitoring information

Tampilkan informasi yang benar-benar tersedia.

Contoh:
- FPS.
- Detected faces.
- Connection status.
- AI status.
- Last frame received.
- Reconnection count.

Gunakan label yang sesuai dengan arti field backend.

Jangan menampilkan metrik yang tidak disediakan atau tidak bisa dihitung secara valid.

### Average Confidence

Average Confidence bukan field runtime yang boleh diasumsikan tersedia.

Jika ingin menampilkannya:
- Ambil dari confidence score pada detection logs.
- Tentukan rentang waktu perhitungan.
- Gunakan jumlah sampel yang jelas.
- Jangan mengklaim sebagai rata-rata seluruh riwayat jika hanya menghitung data dari satu halaman pagination.
- Jika tidak bisa dihitung secara valid, jangan tampilkan metrik tersebut.

## 7.4 Camera controls

Audit terlebih dahulu apakah backend mendukung:
- Enable/disable camera.
- Start/stop AI.
- Restart camera.
- Reconnect.
- Edit camera.
- Delete camera.

Tampilkan hanya kontrol yang benar-benar didukung.

Jangan mengasumsikan bahwa `is_active` sama dengan status AI.

Setiap action harus:
- Menggunakan HTTP method yang benar.
- Menggunakan request body yang sesuai.
- Memiliki loading state.
- Memiliki success feedback.
- Memiliki error feedback.
- Memperbarui UI berdasarkan response backend.

Untuk tindakan destruktif, gunakan konfirmasi.

---

# 8. RESPONSIVE DESIGN

Desain harus diuji pada:
- Desktop 1920px.
- Laptop 1440px.
- Laptop 1366px.
- Tablet.
- Mobile.

Prioritaskan pengalaman desktop karena dashboard digunakan untuk monitoring.

Pada desktop:
- Camera grid menggunakan kolom yang adaptif.
- Floating sidebar tidak mendorong main content.
- Sidebar dapat di-resize dan collapse.

Pada tablet:
- Grid menyesuaikan lebar.
- Sidebar tidak boleh menutupi seluruh informasi penting.
- Pertimbangkan panel yang dapat dibuka sebagai overlay.

Pada mobile:
- Sidebar berubah menjadi drawer.
- Sidebar tidak boleh memaksakan ukuran desktop.
- Camera card tetap mudah diakses.
- Video viewer tetap mempertahankan rasio.
- Tombol dan area interaksi nyaman disentuh.

Pastikan tidak ada horizontal overflow.

---

# 9. INTERACTION DAN UX DETAILS

Semua interaksi harus berfungsi.

Perhatikan:
- Loading state.
- Skeleton state jika sesuai.
- Empty state.
- Error state.
- Disabled state.
- Hover state.
- Focus state.
- Active state.
- Success feedback.
- Confirmation dialog.
- Network error.
- Reconnection.

Jangan membuat tombol yang hanya dekoratif.

Jangan membuat interaksi palsu.

Jangan menampilkan data statis yang seolah-olah data backend.

Gunakan optimistic update hanya jika aman dan konsisten dengan response backend.

Gunakan debounce untuk pencarian/filter yang memerlukan request berulang.

Pastikan perubahan tab tidak menyebabkan request berlebihan.

---

# 10. IMPLEMENTATION RULES

Implementasikan dengan Astro dan teknologi yang sudah digunakan project.

Ketentuan:
- Ikuti struktur folder existing.
- Gunakan reusable components.
- Pisahkan API layer dari UI.
- Hindari duplikasi logic.
- Jangan menaruh semua logic di satu file.
- Gunakan type/schema yang sesuai jika project menggunakan TypeScript.
- Hindari penggunaan `any` tanpa alasan.
- Jangan menambahkan dependency besar jika native implementation sudah mencukupi.
- Jangan merusak authentication flow.
- Jangan mengekspos environment secrets.
- Jangan mengubah endpoint backend berdasarkan asumsi.
- Jangan menghapus fitur existing yang masih digunakan.
- Jangan menambahkan data mock untuk menggantikan API.

Jika memerlukan komponen interaktif di Astro, gunakan pendekatan client-side yang sesuai dengan arsitektur project saat ini. Jangan mengubah seluruh aplikasi menjadi SPA tanpa alasan.

Pastikan route `/camera/{id}` dapat diakses langsung dan bekerja setelah refresh sesuai konfigurasi deployment Astro.

---

# 11. TESTING DAN QUALITY CHECK

Setelah implementasi, lakukan pemeriksaan berikut.

## Functional testing

- Dashboard dapat dimuat.
- Camera list mengambil data backend.
- Camera status sesuai backend.
- Camera card menampilkan preview yang benar.
- Klik card membuka detail berdasarkan ID.
- Direct URL detail kamera berfungsi.
- Refresh halaman detail tetap berfungsi.
- Video stream dapat ditampilkan dengan mekanisme autentikasi yang benar.
- Sidebar dapat dibuka dan ditutup.
- Sidebar dapat di-resize.
- Resize tidak menggeser main content.
- Tab Detail Logs berfungsi.
- Tab Users menggunakan data backend jika tersedia.
- Tab Course menggunakan data backend jika tersedia.
- Add Camera menggunakan flow backend yang tersedia.
- Error dan empty state ditampilkan dengan benar.

## Visual testing

Periksa:
- Alignment.
- Spacing.
- Typography.
- Card proportions.
- Grid proportions.
- Sidebar dimensions.
- Video aspect ratio.
- Responsive behavior.
- Consistency ant halaman.

## Technical testing

Jalankan:
- Type checking jika tersedia.
- Linter.
- Build.
- Test suite yang tersedia.

Perbaiki error yang muncul akibat perubahan.

Jangan mengklaim testing berhasil jika belum benar-benar menjalankannya.

---

# 12. URUTAN PENGERJAAN

Kerjakan dengan urutan berikut:

**Phase 1 — Audit**
1. Baca `professional-ui-ux/SKILL.md`.
2. Audit frontend Astro.
3. Audit backend repository.
4. Petakan endpoint dan schema.
5. Identifikasi fitur yang tersedia dan belum tersedia.
6. Identifikasi komponen yang dapat digunakan kembali.

**Phase 2 — Design**
1. Tentukan visual direction.
2. Buat design tokens.
3. Tentukan layout dan hierarchy.
4. Rancang Camera Workspace.
5. Rancang floating sidebar.
6. Rancang Camera Detail.
7. Tentukan responsive behavior.

**Phase 3 — Implementation**
1. Implementasikan design system.
2. Implementasikan layout utama.
3. Implementasikan Camera Workspace.
4. Implementasikan camera grid.
5. Implementasikan Add Camera card.
6. Implementasikan floating sidebar.
7. Implementasikan tab Detail Logs, Users, Course.
8. Implementasikan route detail kamera.
9. Implementasikan video viewer dan monitoring information.
10. Integrasikan seluruh komponen dengan API backend.

**Phase 4 — Verification**
1. Jalankan frontend.
2. Uji integrasi backend.
3. Uji seluruh interaksi.
4. Uji responsive layout.
5. Perbaiki bug.
6. Jalankan lint, type check, dan build.

Jangan berhenti setelah Phase 1 atau hanya memberikan rencana. Lanjutkan implementasi sampai selesai.

---

# 13. DEFINITION OF DONE

Pekerjaan dianggap selesai jika:

- Dashboard memiliki desain profesional dan konsisten.
- Main content menampilkan camera grid dan Add Camera card.
- Klik camera card langsung menuju halaman `/camera/{id}`.
- Halaman detail menampilkan kamera yang benar berdasarkan ID.
- Video viewer menggunakan stream backend yang benar.
- Floating sidebar berada di sebelah kanan.
- Sidebar dapat di-resize.
- Sidebar dapat dibuka dan ditutup.
- Main content tidak bergeser ketika sidebar diubah ukurannya.
- Sidebar memiliki tab Detail Logs, Users, dan Course.
- Setiap tab menggunakan endpoint yang benar jika tersedia.
- Tidak ada data palsu atau endpoint fiktif.
- Seluruh interaksi penting berfungsi.
- Desain responsif.
- Build berhasil.

---

# 14. LAPORAN AKHIR

Setelah selesai, berikan laporan singkat tetapi jelas yang berisi:

1. Perubahan desain yang dilakukan.
2. Halaman dan komponen yang dibuat atau diperbarui.
3. Endpoint backend yang digunakan.
4. Fitur yang belum dapat diimplementasikan karena keterbatasan backend.
5. Interaksi yang sudah diuji.
6. Hasil lint, type check, dan build.
7. Masalah yang masih tersisa jika ada.

**PRIORITAS UTAMA:**
Jangan mengorbankan integritas data dan kesesuaian backend demi tampilan yang terlihat bagus.

Saya lebih memilih UI yang sederhana, akurat, dan benar-benar berfungsi daripada dashboard yang terlihat mewah tetapi penuh data palsu dan interaksi yang tidak bekerja.

Mulai dari audit project dan skill yang tersedia, kemudian lanjutkan sampai implementasi dan verifikasi selesai.