// ===== DATA (object & array) =====
const LAYANAN = {
  ringan: { nama: "Servis Ringan", harga: 60000, durasi: "45 menit" },
  lengkap: { nama: "Servis Lengkap", harga: 150000, durasi: "2 jam" },
  oli: { nama: "Ganti Oli", harga: 55000, durasi: "20 menit" },
  rem: { nama: "Servis Rem", harga: 45000, durasi: "30 menit" }
};
const STATUS = ["Menunggu", "Dikerjakan", "Selesai"];
const JAM = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00"];
const KUNCI = "bookingBengkel";

// ===== PENYIMPANAN =====
function ambilData() {
  try { return JSON.parse(localStorage.getItem(KUNCI)) || []; }
  catch (e) { return []; }
}
function simpanData(data) {
  localStorage.setItem(KUNCI, JSON.stringify(data));
}
function rupiah(angka) {
  return "Rp" + angka.toLocaleString("id-ID");
}
// Tanggal lokal format YYYY-MM-DD (toISOString memakai UTC, bisa meleset sehari)
function hariIni() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// ===== HALAMAN LAYANAN =====
function halamanLayanan() {
  const wadah = document.getElementById("daftarLayanan");
  for (const kode in LAYANAN) {
    const l = LAYANAN[kode];
    const kartu = document.createElement("article");
    kartu.className = "card";
    kartu.innerHTML = `<h2>${l.nama}</h2><p>${rupiah(l.harga)} · ${l.durasi}</p>
      <a class="tombol" href="booking.html?layanan=${kode}">Booking layanan ini</a>`;
    wadah.appendChild(kartu);
  }
}

// ===== HALAMAN BOOKING =====
function validasi(d) {
  const error = {};
  const tahunIni = new Date().getFullYear();
  const jamSekarang = new Date().toTimeString().slice(0, 5);
  if (d.nama.length < 3) error.nama = "Isi nama minimal 3 huruf.";
  if (!/^(\+62|0)8\d{7,11}$/.test(d.hp)) error.hp = "Isi nomor HP yang valid, contoh 081234567890.";
  if (!/^[A-Z]{1,2}\s?\d{1,4}\s?[A-Z]{0,3}$/.test(d.plat)) error.plat = "Format nomor polisi: D 1234 ABC.";
  if (d.motor.length < 3) error.motor = "Isi merek dan tipe motor.";
  if (d.tahun < 1980 || d.tahun > tahunIni + 1) error.tahun = "Isi tahun antara 1980 dan " + (tahunIni + 1) + ".";
  if (!LAYANAN[d.layanan]) error.layanan = "Pilih jenis layanan.";
  if (!d.tanggal || d.tanggal < hariIni()) error.tanggal = "Pilih tanggal hari ini atau sesudahnya.";
  else if (new Date(d.tanggal + "T00:00").getDay() === 0) error.tanggal = "Bengkel tutup hari Minggu.";
  if (!d.jam) error.jam = "Pilih jam servis.";
  else if (d.tanggal === hariIni() && d.jam <= jamSekarang) error.jam = "Jam ini sudah lewat.";
  else if (ambilData().some(b => b.tanggal === d.tanggal && b.jam === d.jam && b.status !== "Selesai"))
    error.jam = "Jadwal sudah terisi, pilih jam lain.";
  return error;
}

function halamanBooking() {
  const form = document.getElementById("formBooking");
  const pilihLayanan = form.elements.layanan;
  for (const kode in LAYANAN) pilihLayanan.add(new Option(LAYANAN[kode].nama, kode));
  JAM.forEach(j => form.elements.jam.add(new Option(j, j)));
  form.elements.tanggal.min = hariIni();

  function tampilEstimasi() {
    const l = LAYANAN[pilihLayanan.value];
    document.getElementById("estimasi").textContent =
      l ? `Estimasi biaya ${rupiah(l.harga)}, lama ${l.durasi}.` : "";
  }
  pilihLayanan.value = new URLSearchParams(location.search).get("layanan") || "";
  if (pilihLayanan.selectedIndex < 0) pilihLayanan.value = "";
  tampilEstimasi();
  pilihLayanan.addEventListener("change", tampilEstimasi);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const d = Object.fromEntries(new FormData(form));
    for (const k in d) d[k] = d[k].trim();
    d.plat = d.plat.toUpperCase();
    const error = validasi(d);
    form.querySelectorAll("input, select").forEach(el => {
      el.nextElementSibling.textContent = error[el.name] || "";
    });
    if (Object.keys(error).length > 0) {
      form.elements[Object.keys(error)[0]].focus();
      return;
    }
    const data = ambilData();
    data.push({ ...d, id: Date.now(), status: STATUS[0] });
    simpanData(data);
    alert("Booking berhasil dibuat.");
    location.href = "status.html";
  });
}

// ===== HALAMAN STATUS (jQuery) =====
function tampilBooking() {
  const data = ambilData();
  const kata = $("#cari").val().toLowerCase();
  const filter = $("#filter").val();

  $("#ringkasan").empty();
  STATUS.forEach(s => {
    const jumlah = data.filter(b => b.status === s).length;
    $("#ringkasan").append($("<div class='card'>").text(`${s}: ${jumlah}`));
  });

  const hasil = data.filter(b =>
    (b.nama + " " + b.plat).toLowerCase().includes(kata) && (!filter || b.status === filter));
  const $daftar = $("#daftarBooking").empty();
  if (hasil.length === 0) {
    $daftar.append("<p>Tidak ada booking. <a href='booking.html'>Buat booking</a></p>");
    return;
  }
  hasil.forEach(b => {
    // .text() mencegah input pengguna dijalankan sebagai HTML
    const $kartu = $("<article class='card booking'>").attr("data-id", b.id);
    $kartu.append($("<h2>").text(`${b.plat} · ${b.motor} (${b.tahun})`));
    $kartu.append($("<p>").text(`${b.nama}, ${b.hp}`));
    $kartu.append($("<p>").text(`${LAYANAN[b.layanan].nama}, ${b.tanggal} pukul ${b.jam}`));
    if (b.keluhan) $kartu.append($("<p>").text("Keluhan: " + b.keluhan));
    $kartu.append($("<p>").text("Status: " + b.status));
    if (b.status !== "Selesai") $kartu.append("<button class='lanjut'>Lanjutkan status</button> ");
    $kartu.append("<button class='hapus'>Hapus booking</button>");
    $daftar.append($kartu);
  });
}

function halamanStatus() {
  STATUS.forEach(s => $("#filter").append(new Option(s, s)));
  $("#cari").on("input", tampilBooking);
  $("#filter").on("change", tampilBooking);
  $("#daftarBooking").on("click", "button", function () {
    const id = Number($(this).closest("article").attr("data-id"));
    let data = ambilData();
    if ($(this).hasClass("lanjut")) {
      const b = data.find(x => x.id === id);
      b.status = STATUS[STATUS.indexOf(b.status) + 1];
    } else {
      if (!confirm("Hapus booking ini?")) return;
      data = data.filter(x => x.id !== id);
    }
    simpanData(data);
    tampilBooking();
  });
  tampilBooking();
}

// ===== JALANKAN SESUAI HALAMAN =====
const halaman = document.body.dataset.page;
document.querySelector(`nav a[href="${halaman}.html"]`).setAttribute("aria-current", "page");
if (halaman === "index") halamanLayanan();
else if (halaman === "booking") halamanBooking();
else if (halaman === "status") halamanStatus();

