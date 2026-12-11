const SPREADSHEET_ID = '17mtt8yIn2y2PW5qFG32egoamQDlwlOkunXEO9lq2rlE';
const SHEET_NAME = 'Korpus_Puasa_Bedug';
const QUESTION_KEYS = ["q1_aturan_puasa_bedug","q2_tanda_berbuka","q3_momen_berat_strategi","q4_buku_kegiatan_ramadan","q5_gaya_orang_tua","q6_kesepakatan_hadiah","q7_reaksi_batal","q8_suasana_teman_sebaya","q9_batal_diam_diam","q10_bandingkan_buku_ramadan","q11_aktivitas_siang_teman","q12_proses_bertahap","q13_pemicu_naik_kelas", "Q14_Puasa_Saat_Ini", "Q15_Sikap_Makna_Rusia"];
const HEADERS = ['Timestamp','Informant_ID','Consent_Agreed','Nama_Admin_Only','Usia_Saat_Ini','Jenis_Kelamin','Daerah_Masa_Kecil','Usia_Puasa_Bedug','Usia_Puasa_Penuh','Jenis_Sekolah','Q1_Aturan_Puasa_Bedug','Q2_Tanda_Berbuka','Q3_Momen_Berat_Strategi','Q4_Buku_Kegiatan_Ramadan','Q5_Gaya_Orang_Tua','Q6_Kesepakatan_Hadiah','Q7_Reaksi_Batal','Q8_Suasana_Teman_Sebaya','Q9_Batal_Diam_Diam','Q10_Bandingkan_Buku_Ramadan','Q11_Aktivitas_Siang_Teman','Q12_Proses_Bertahap','Q13_Pemicu_Naik_Kelas','Q14_Puasa_Saat_Ini','Q15_Sikap_Makna_Rusia','Thematic_Tags'];
const THEMES = {
  'jadwal-bertahap':['bertahap','setengah hari','zuhur','dzuhur','asar'],
  'tanda-bedug-azan':['bedug','azan','adzan','jam dinding','aba-aba'],
  'buku-ramadan':['buku kegiatan','buku ramadan','mencentang','tanda tangan'],
  'kontrak-hadiah-thr':['hadiah','thr','imbalan','uang lebaran','janji'],
  'sahur-keliling':['sahur','keliling','kentongan','bangunkan'],
  'batal-diam-diam':['diam-diam','sembunyi','ketahuan','jajan','wudu'],
  'kompetisi-sebaya':['adu kuat','gengsi','mengejek','lomba','membandingkan'],
  'transisi-puasa-penuh':['puasa penuh','sehari penuh','magrib','naik kelas']
};
function doPost(e) {
  let data;
  try { if (e.postData.contents.length > 160000) throw Error('Panjang'); data = JSON.parse(e.postData.contents); }
  catch { return json_({status:'error',pesan:'Jawaban tidak terbaca atau terlalu panjang.'}); }
  if (!data || typeof data !== 'object') return json_({status:'error',pesan:'Jawaban tidak terbaca.'});
  const age = Number(data.usia_saat_ini);
  const name = text_(data.nama,120), region = text_(data.daerah_masa_kecil);
  const first = text_(data.usia_puasa_bedug), full = text_(data.usia_puasa_penuh);
  const gender = ['Laki-laki','Perempuan'].includes(data.jenis_kelamin) ? data.jenis_kelamin : '';
  const allowed = ['TK Umum','TK Islam (RA)','SD Umum','SDIT','MI atau Madrasah'];
  const schools = Array.isArray(data.jenis_sekolah) ? [...new Set(data.jenis_sekolah)] : [];
  const answers = QUESTION_KEYS.map(key => text_(data[key]));
  if (data.consent_agreed !== true || !Number.isInteger(age) || age < 15 || age > 45 || !name || !region || !first || !full || !schools.length || schools.some(x => !allowed.includes(x)) || answers.some(x => !x))
    return json_({status:'error',pesan:'Ada jawaban wajib yang belum lengkap.'});
  const corpus = answers.join(' ').toLowerCase();
  const tags = Object.keys(THEMES).filter(tag => THEMES[tag].some(word => corpus.includes(word))).join(', ');
  const id = text_(data.request_id,80);
  const note = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? 'Kiriman: '+id : '';
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const book = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    const lastRow = sheet.getLastRow();
    prepareHeaders_(sheet, lastRow);
    let lastNumber = 0;
    if (lastRow > 1) {
      const codes = sheet.getRange(2,2,lastRow-1,1);
      const values = codes.getValues(), notes = note ? codes.getNotes() : [];
      for (let i=0;i<values.length;i++) {
        const match = /^HSE-(\d{2,})$/.exec(values[i][0]);
        if (!match) continue;
        if (note && notes[i]?.[0] === note) return json_({status:'ok',kode:values[i][0]});
        lastNumber = Math.max(lastNumber,Number(match[1]));
      }
    }
    const kode = 'HSE-'+String(lastNumber+1).padStart(2,'0');
    const row = Math.max(lastRow+1,2);
    if (row > sheet.getMaxRows()) sheet.insertRowsAfter(sheet.getMaxRows(),1);
    sheet.getRange(row,2).setNote(note || null);
    sheet.getRange(row,1,1,HEADERS.length).setValues([[new Date(),kode,true,sheetText_(name),age,gender,sheetText_(region),sheetText_(first),sheetText_(full),sheetText_(schools.join(', ')),...answers.map(sheetText_),tags]]);
    SpreadsheetApp.flush();
    return json_({status:'ok',kode});
  } catch (error) { console.error(error.message); return json_({status:'error',pesan:'Jawaban belum bisa disimpan.'}); }
  finally { if (lock.hasLock()) lock.releaseLock(); }
}
function prepareHeaders_(sheet, lastRow) {
  const firstNewColumn = HEADERS.indexOf('Q14_Puasa_Saat_Ini') + 1;
  if (lastRow) {
    const header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    if (HEADERS.every((name, i) => header[i] === name)) return;
    const prefixMatches = HEADERS.slice(0, firstNewColumn - 1).every((name, i) => header[i] === name);
    if (!prefixMatches) throw Error('Header korpus tidak dikenal.');
    if (header[firstNewColumn - 1] === 'Thematic_Tags') {
      sheet.insertColumnsBefore(firstNewColumn, 2);
    } else if (header[firstNewColumn - 1] !== '' || header[firstNewColumn] !== '' ||
               header[firstNewColumn + 1] !== 'Thematic_Tags') {
      throw Error('Header korpus tidak dikenal.');
    }
    // Kolom disisipkan beserta pergeseran tag lama. Penulisan header dapat diulang.
    sheet.getRange(1, firstNewColumn, 1, 2).setValues([HEADERS.slice(firstNewColumn - 1, firstNewColumn + 1)]);
    return;
  }
  const width = sheet.getMaxColumns();
  if (width < HEADERS.length) sheet.insertColumnsAfter(width, HEADERS.length - width);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
  sheet.setFrozenRows(1);
}
function text_(value,limit=4000) { return typeof value === 'string' ? value.trim().slice(0,limit) : ''; }
function sheetText_(value) { return /^[=+@-]/.test(value) ? "'"+value : value; }
function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
