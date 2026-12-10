'use strict';
/* Pesan semangat. Disesuaikan dengan mood terakhir di jurnal. Nada: hangat, jujur, tidak menggurui. */
const PESAN = {
  umum: [
    'Kamu tidak sedang melawan dirimu sendiri. Kamu sedang merawat dirimu, dan itu keberanian yang nyata.',
    'Hari ini tidak harus sempurna. Cukup satu langkah kecil: minum obat, tarik napas, lalu lanjut pelan-pelan.',
    'Otak yang bekerja dengan caranya sendiri bukan otak yang rusak. Ia hanya butuh dukungan, dan kamu sedang memberikannya.',
    'Lupa itu manusiawi. Yang penting kamu kembali lagi, dan hari ini kamu kembali.',
    'Berobat bukan tanda lemah. Itu tanda kamu serius menjaga hidupmu, usahamu, dan orang-orang yang kamu sayangi.',
    'Kamu sudah melewati 100% hari terberat dalam hidupmu sampai hari ini. Rekor itu luar biasa.',
    'Konsistensi kecil mengalahkan semangat besar yang sebentar. Satu dosis hari ini adalah hadiah untuk dirimu esok hari.',
    'Kamu berharga bukan karena seberapa produktif kamu hari ini, tapi karena kamu ada.',
    'Catatan jurnalmu bukan beban. Itu peta yang membantu dokter menemukan jalan terbaik untukmu.',
    'Istirahat bukan kemalasan. Pemulihan juga bagian dari kerja keras.',
    'Usahamu butuh kamu yang sehat. Dan kamu, jauh lebih berharga daripada usahamu.',
    'Banyak orang hebat hidup berdampingan dengan kondisi yang sama sepertimu. Kamu tidak sendirian, dan kamu tidak aneh.',
  ],
  stabil: [
    'Hari yang stabil adalah hasil kerja kerasmu, bukan kebetulan. Nikmati, dan terima kasih pada dirimu sendiri.',
    'Kestabilan adalah fondasi. Di atasnya kamu bisa membangun usaha, hubungan, dan mimpi-mimpimu.',
    'Mood yang tenang hari ini lahir dari rutinitas kecil yang kamu jaga. Teruskan, kamu sedang berada di jalur yang benar.',
  ],
  rendah: [
    'Hari ini terasa berat, dan itu valid. Kamu tidak harus kuat sendirian. Cukup lakukan satu hal kecil: minum air, minum obat, atau kabari satu orang yang kamu percaya.',
    'Perasaan ini nyata, tetapi ia bukan seluruh dirimu dan ia tidak permanen. Gelombang ini akan surut, seperti yang sudah-sudah.',
    'Kalau hari ini kamu hanya bisa bertahan, itu sudah cukup. Bertahan juga sebuah prestasi.',
    'Kamu tidak malas dan tidak lemah. Ini gejala, bukan karakter. Pelan-pelan saja, tidak ada yang mengejarmu.',
    'Tolong jangan menyimpan ini sendirian. Ceritakan pada dokter atau orang terdekat. Meminta tolong adalah bentuk keberanian.',
    'Gelap malam ini tidak akan menjadi gelap selamanya. Kamu sudah pernah melewatinya, dan kamu akan melewatinya lagi.',
  ],
  tinggi: [
    'Energimu sedang tinggi, dan itu bisa terasa luar biasa. Tapi tidur dan ritme adalah pelindungmu. Tunda keputusan besar sampai besok, dan tidurlah dulu.',
    'Ide yang bagus akan tetap bagus besok pagi. Tulis dulu, jangan langsung dieksekusi malam ini.',
    'Merasa sangat baik sering berarti obatmu bekerja. Jangan berhenti atau mengubah dosis tanpa bicara dengan dokter.',
    'Kalau pikiran terasa melaju kencang atau kamu merasa tidak perlu tidur, kabari dokter lebih cepat. Itu langkah yang cerdas, bukan kegagalan.',
    'Sebelum transaksi besar, janji besar, atau keputusan bisnis penting, tarik napas dulu dan diskusikan dengan orang yang kamu percaya.',
  ],
  setelahMinum: [
    'Satu langkah merawat diri, selesai. Bangga padamu! 💛',
    'Keren! Kamu menjaga dirimu hari ini. 🌟',
    'Terima kasih sudah peduli pada dirimu sendiri. 💪',
    'Dosis tercatat. Kamu hebat, lanjutkan!',
    'Konsistensi kecil, dampak besar. 🙌',
    'Kamu tidak sendirian dalam perjalanan ini. 💛',
  ],
  darurat: 'Jika muncul pikiran untuk menyakiti diri atau mengakhiri hidup, segera hubungi dokter/IGD terdekat, orang yang kamu percaya, atau layanan kesehatan jiwa Kemenkes 119 ext. 8. Kamu berhak mendapat pertolongan sekarang.',
};
