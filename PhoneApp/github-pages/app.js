/* =====================================================================
   TableStudio — application logic (bilingual, 7 slots, date row, row check
   with date, green highlight, uncheck confirm, stats page, resizable)
   ===================================================================== */
'use strict';
const PHONE_READ_ONLY = true;

const firebaseConfig = {
  apiKey: "AIzaSyBMxZfyvaV90x4QqBe4HqBk66ItzcWdW1U",
  authDomain: "reports-server-a9bb3.firebaseapp.com",
  projectId: "reports-server-a9bb3",
  storageBucket: "reports-server-a9bb3.firebasestorage.app",
  messagingSenderId: "666700340561",
  appId: "1:666700340561:web:92e5bdaeec192191eb8770",
  measurementId: "G-T4NBMDLTTL"
};
let fbApp = null, fbDb = null;
try {
  if (typeof firebase !== 'undefined') {
    fbApp = firebase.initializeApp(firebaseConfig);
    fbDb = firebase.firestore();
    try { fbDb.enablePersistence({ synchronizeTabs: true }).catch(() => {}); } catch (e) {}
  }
} catch (e) { console.warn('Firebase init failed', e); }
/* Desktop (pywebview) persistence shim */
(function () {
  try {
    const x = new XMLHttpRequest();
    x.open('GET', '/api/data', false);
    x.send();
    if (x.status === 200) {
      const shim = {
        _read: function () {
          try {
            const r = new XMLHttpRequest();
            r.open('GET', '/api/data', false);
            r.send();
            if (r.status === 200) return r.responseText || '';
          } catch (e) {}
          return '';
        },
        _write: function (val) {
          try {
            const r = new XMLHttpRequest();
            r.open('POST', '/api/data', false);
            r.setRequestHeader('Content-Type', 'text/plain; charset=utf-8');
            r.send(val);
          } catch (e) {}
        },
        getItem: function (k) {
          const raw = this._read();
          if (!raw) return null;
          try {
            const o = JSON.parse(raw);
            return (o && Object.prototype.hasOwnProperty.call(o, k)) ? o[k] : null;
          } catch (e) { return null; }
        },
        setItem: function (k, v) {
          let o = {};
          try { o = JSON.parse(this._read()) || {}; } catch (e) { o = {}; }
          o[k] = String(v);
          this._write(JSON.stringify(o));
        },
        removeItem: function (k) {
          let o = {};
          try { o = JSON.parse(this._read()) || {}; } catch (e) { o = {}; }
          delete o[k];
          this._write(JSON.stringify(o));
        },
        clear: function () { this._write('{}'); },
        key: function () { return null; },
        get length() { try { return Object.keys(JSON.parse(this._read()) || {}).length; } catch (e) { return 0; } }
      };
      try {
        Object.defineProperty(window, 'localStorage', { value: shim, writable: true, configurable: true });
      } catch (e) {
        window.localStorage = shim;
      }
    }
  } catch (e) {}
})();


const LS_KEY = 'TableStudio.v5';
const MAX_ROWS = 1000;
const DEFAULT_COL_WIDTH = 140;
const DEFAULT_ROW_HEIGHT = 34;

/* ---------------------------------------------------------------------
   i18n
   --------------------------------------------------------------------- */
const I18N = {
  en: {
    newTable: 'New table',
    ordersType: 'Orders (5 slots)',
    itemsType: 'Items (6 slots)',
    newFolder: '+ Folder',
    import: 'Import',
    export: 'Export',
    exportXlsx: 'Excel (.xlsx)',
    exportCsv: 'CSV (.csv)',
    exportJson: 'Backup (.json)',
    statistics: 'Statistics',
    tables: 'Reports',
    disbursement: 'Record preview',
    monthlyTables: 'Monthly reports',
    print: 'Print',
    searchPlaceholder: 'Search…',
    searchAll: 'All',
    searchNames: 'Names',
    searchNumbers: 'Numbers',
    searchDates: 'Dates',
    searchFolders: 'Folder names',
    advToggle: 'Advanced filters',
    dateFrom: 'Date from',
    dateTo: 'Date to',
    number: 'Number',
    clearFilters: 'Clear filters',
    folders: 'Folders',
    files: 'Files (tables)',
    allFolders: 'All folders',
    uncategorized: 'Uncategorized',
    noFiles: 'No files here.\nCreate one.',
    noTable: 'No table selected',
    noTableSub: 'Create a new table or pick one from the sidebar.',
    createTable: 'Create a table',
    headlinePlaceholder: 'Table headline…',
    tableDate: 'Table date',
    metaRows: 'rows',
    metaSlots: 'slots',
    metaChecked: 'checked',
    metaEdited: 'edited',
    folderLabel: 'Folder',
    addRow: '+ Add row',
    statsPage: 'Statistics page',
    statsCircular: 'Statistics (circular)',
    showStats: 'Show statistics',
    hideStats: 'Hide statistics',
    addStat: '+ Add statistic',
    statThisTable: 'This table',
    statThisFolder: 'This folder',
    statAllData: 'All data',
    noStats: 'No statistics. Add one above.',
    checked: 'checked',
    unchecked: 'unchecked',
    checkedOn: 'Checked on',
    uncheckConfirm: 'Uncheck this row? It was checked on {date}.',
    allChangesSaved: 'All changes saved',
    saving: 'Saving…',
    saveFailed: 'Save failed — storage unavailable',
    folderNamePrompt: 'Folder name',
    renameFolderPrompt: 'Rename folder',
    renameTablePrompt: 'Rename table',
    deleteFolderConfirm: 'Delete folder "{name}"? Tables inside become uncategorized.',
    deleteTableConfirm: 'Delete "{name}"? This cannot be undone.',
    folderCreated: 'Folder created',
    folderDeleted: 'Folder deleted',
    tableDeleted: 'Table deleted',
    tableDuplicated: 'Table duplicated',
    renamed: 'Renamed',
    saved: 'Saved',
    imported: 'Imported "{name}"',
    exportedXlsx: 'Exported Excel file',
    exportedCsv: 'Exported CSV file',
    backupExported: 'Backup exported',
    backupImported: 'Backup imported',
    nothingToImport: 'Nothing to import from that file',
    couldNotImport: 'Could not import file',
    excelNotLoaded: 'Excel support not loaded. Import CSV or JSON instead.',
    storageFull: 'Could not save changes',
    rowLimit: 'Row limit reached',
    printed: 'printed',
    rows: 'rows',
    slots: 'slots',
    noMatches: 'No matches found.',
    searchFolders: 'Folders',
    searchFiles: 'Files',
    searchSlots: 'Slots',
    folderBadge: 'folder',
    fileBadge: 'file',
    slotBadge: 'slot',
    rename: 'Rename',
    duplicate: 'Duplicate',
    delete: 'Delete',
    confirm: 'Confirm',
    cancel: 'Cancel',
    ok: 'OK',
    close: 'Close',
    newFolder2: 'New folder',
    themeToggle: 'Toggle dark / light mode',
    excelNotLoadedExport: 'Excel support not loaded (offline?). Try CSV export.',
    statChecked: 'checked',
    statsPageTitle: 'Statistics',
    statsPageSub: 'Overview of all tables, folders and slot values.',
    allTables: 'All tables',
    value: 'Value',
    checkedCount: 'Checked',
    uncheckedCount: 'Unchecked',
    totalOrder: 'Total order',
    completed: 'Completed',
    unfinished: 'Unfinished',
    noData: 'No data yet.',
    backToTables: 'Back to tables'
  },
  ar: {
    newTable: 'جدول جديد',
    ordersType: 'طلبات (5 خانات)',
    itemsType: 'مواد (6 خانات)',
    newFolder: '+ مجلد',
    import: 'استيراد',
    export: 'تصدير',
    exportXlsx: 'إكسل (.xlsx)',
    exportCsv: 'CSV (.csv)',
    exportJson: 'نسخة احتياطية (.json)',
    statistics: 'إحصائيات',
    tables: 'تقارير',
    disbursement: 'محضر معاينة',
    monthlyTables: 'تقارير شهرية',
    print: 'طباعة',
    searchPlaceholder: 'بحث…',
    searchAll: 'الكل',
    searchNames: 'أسماء',
    searchNumbers: 'أرقام',
    searchDates: 'تواريخ',
    searchFolders: 'أسماء المجلدات',
    advToggle: 'فلاتر متقدمة',
    dateFrom: 'من تاريخ',
    dateTo: 'إلى تاريخ',
    number: 'رقم',
    clearFilters: 'مسح الفلاتر',
    folders: 'المجلدات',
    files: 'الملفات (الجداول)',
    allFolders: 'جميع المجلدات',
    uncategorized: 'غير مصنف',
    noFiles: 'لا توجد ملفات هنا.\nأنشئ واحداً.',
    noTable: 'لم يتم اختيار جدول',
    noTableSub: 'أنشئ جدولاً جديداً أو اختر واحداً من الشريط الجانبي.',
    createTable: 'إنشاء جدول',
    headlinePlaceholder: 'عنوان الجدول…',
    tableDate: 'تاريخ الجدول',
    metaRows: 'صفوف',
    metaSlots: 'خانات',
    metaChecked: 'محدد',
    metaEdited: 'عُدِّل',
    folderLabel: 'المجلد',
    addRow: '+ إضافة صف',
    statsPage: 'صفحة الإحصائيات',
    statsCircular: 'إحصائيات (دائرية)',
    showStats: 'عرض الإحصائيات',
    hideStats: 'إخفاء الإحصائيات',
    addStat: '+ إضافة إحصائية',
    statThisTable: 'هذا الجدول',
    statThisFolder: 'هذا المجلد',
    statAllData: 'جميع البيانات',
    noStats: 'لا توجد إحصائيات. أضف واحدة أعلاه.',
    checked: 'محدد',
    unchecked: 'غير محدد',
    checkedOn: 'حُدِّد في',
    uncheckConfirm: 'إلغاء تحديد هذا الصف؟ تم تحديده في {date}.',
    allChangesSaved: 'تم حفظ جميع التغييرات',
    saving: 'جارٍ الحفظ…',
    saveFailed: 'فشل الحفظ — التخزين غير متاح',
    folderNamePrompt: 'اسم المجلد',
    renameFolderPrompt: 'إعادة تسمية المجلد',
    renameTablePrompt: 'إعادة تسمية الجدول',
    deleteFolderConfirm: 'حذف المجلد "{name}"؟ تصبح الجداول بداخله غير مصنفة.',
    deleteTableConfirm: 'حذف "{name}"؟ لا يمكن التراجع عن هذا.',
    folderCreated: 'تم إنشاء المجلد',
    folderDeleted: 'تم حذف المجلد',
    tableDeleted: 'تم حذف الجدول',
    tableDuplicated: 'تم نسخ الجدول',
    renamed: 'تمت إعادة التسمية',
    saved: 'تم الحفظ',
    imported: 'تم استيراد "{name}"',
    exportedXlsx: 'تم تصدير ملف إكسل',
    exportedCsv: 'تم تصدير ملف CSV',
    backupExported: 'تم تصدير النسخة الاحتياطية',
    backupImported: 'تم استيراد النسخة الاحتياطية',
    nothingToImport: 'لا يوجد ما يمكن استيراده من هذا الملف',
    couldNotImport: 'تعذر استيراد الملف',
    excelNotLoaded: 'دعم إكسل غير محمل. استورد CSV أو JSON بدلاً من ذلك.',
    storageFull: 'تعذر حفظ التغييرات',
    rowLimit: 'تم الوصول إلى حد الصفوف',
    printed: 'طُبع',
    rows: 'صفوف',
    slots: 'خانات',
    noMatches: 'لا توجد نتائج.',
    searchFolders: 'المجلدات',
    searchFiles: 'الملفات',
    searchSlots: 'الخانات',
    folderBadge: 'مجلد',
    fileBadge: 'ملف',
    slotBadge: 'خانة',
    rename: 'إعادة تسمية',
    duplicate: 'نسخ',
    delete: 'حذف',
    confirm: 'تأكيد',
    cancel: 'إلغاء',
    ok: 'موافق',
    close: 'إغلاق',
    newFolder2: 'مجلد جديد',
    themeToggle: 'تبديل الوضع الداكن/الفاتح',
    excelNotLoadedExport: 'دعم إكسل غير محمل (غير متصل؟). جرب تصدير CSV.',
    statChecked: 'محدد',
    statsPageTitle: 'إحصائيات',
    statsPageSub: 'نظرة عامة على جميع الجداول والمجلدات وقيم الخانات.',
    allTables: 'جميع الجداول',
    value: 'القيمة',
    checkedCount: 'محدد',
    uncheckedCount: 'غير محدد',
    totalOrder: 'إجمالي الطلبات',
    completed: 'مكتمل',
    unfinished: 'غير مكتمل',
    noData: 'لا توجد بيانات بعد.',
    backToTables: 'العودة إلى الجداول'
  }
};

function t(key) {
  const lang = currentLang || 'en';
  if (I18N[lang] && I18N[lang][key] != null) return I18N[lang][key];
  if (I18N.en[key] != null) return I18N.en[key];
  return key;
}

function applyLang() {
  const lang = (state && state.lang) || 'en';
  currentLang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
  document.body.classList.toggle('rtl', lang === 'ar');
  const btnLang = document.getElementById('btnLang');
  if (btnLang) {
    btnLang.textContent = (lang === 'ar') ? 'EN' : 'AR';
    btnLang.title = (lang === 'ar') ? 'English' : 'العربية';
  }
}

/* ---------------------------------------------------------------------
   State
   --------------------------------------------------------------------- */
let currentLang = 'en';
let state = loadState();
currentLang = (state && state.lang) || 'en';

function defaultState() {
  return {
    folders: [], tables: [], activeId: null, activeFolderId: null,
    theme: 'light', lang: 'en', statsOpen: true, view: 'tables',
    searchQuery: '', dateFrom: '', dateTo: '', numFilter: '', searchMode: 'all', disbSearch: '',
    statsDateFrom: '', statsDateTo: '', monthlyDateFrom: '', monthlyDateTo: '',
    donuts: [
      { id: uid(), kind: 'table' },
      { id: uid(), kind: 'folder' },
      { id: uid(), kind: 'all' }
    ]
  };
}

function makeSlots() { return ['رقم الطلب', 'نوع الطلب', 'موقع الطلب', 'تاريخ استلام الطلب', 'تاريخ انجاز الطلب', 'نوع العطل', 'رقم البند']; }

function migrateTable(tb) {
  if (!Array.isArray(tb.columns) || tb.columns.length === 0) {
    tb.tableType = tb.tableType || 'orders';
    tb.columns = tb.tableType === 'items'
      ? ['رقم البند','الصنف','الوحده','الكمية']
      : ['رقم الطلب','نوع الطلب','موقع الطلب','تاريخ استلام الطلب','تاريخ انجاز الطلب','نوع العطل','رقم البند'];
  }
  // migrate older orders tables to include the two new slots
  if (tb.tableType !== 'items') {
    if (!tb.columns.includes('نوع العطل')) tb.columns.push('نوع العطل');
    if (!tb.columns.includes('رقم البند')) tb.columns.push('رقم البند');
  } else {
    // record preview (items) tables use four slots
    tb.columns = ['رقم البند','الصنف','الوحده','الكمية'];
  }
  if (!tb.tableType) tb.tableType = (tb.columns.length === 6 || tb.columns.length === 4) ? 'items' : 'orders';
  const n = tb.columns.length;
  const cols = tb.columns.slice(0, n);
  while (cols.length < n) cols.push('Slot ' + (cols.length + 1));
  tb.columns = cols;
  if (!Array.isArray(tb.rows)) tb.rows = [];
  tb.rows = tb.rows.map(r => {
    const row = Array.isArray(r) ? r.slice(0, n) : [];
    while (row.length < n) row.push('');
    if (n >= 5 && row[3]) row[3] = toHijri(row[3]);
    if (n >= 5 && row[4]) row[4] = toHijri(row[4]);
    return row;
  });
  if (tb.tableType === 'items') {
    tb.rowChecked = [];
    tb.rowCheckedDate = [];
  } else {
    if (!Array.isArray(tb.rowChecked)) tb.rowChecked = tb.rows.map(() => false);
    else {
      while (tb.rowChecked.length < tb.rows.length) tb.rowChecked.push(false);
      tb.rowChecked.length = tb.rows.length;
    }
    if (!Array.isArray(tb.rowCheckedDate)) tb.rowCheckedDate = tb.rows.map(() => null);
    else {
      while (tb.rowCheckedDate.length < tb.rows.length) tb.rowCheckedDate.push(null);
      tb.rowCheckedDate.length = tb.rows.length;
    }
    tb.rowCheckedDate = tb.rowCheckedDate.map(d => d ? toHijri(d) : null);
    if (!Array.isArray(tb.rowNotes)) tb.rowNotes = tb.rows.map(() => '');
    else {
      while (tb.rowNotes.length < tb.rows.length) tb.rowNotes.push('');
      tb.rowNotes.length = tb.rows.length;
    }
  }
  if (!Array.isArray(tb.colWidths) || tb.colWidths.length !== n) {
    tb.colWidths = Array(n).fill(DEFAULT_COL_WIDTH);
  }
  if (!Array.isArray(tb.rowHeights)) tb.rowHeights = [];
  while (tb.rowHeights.length < tb.rows.length) tb.rowHeights.push(DEFAULT_ROW_HEIGHT);
  tb.rowHeights.length = tb.rows.length;
  if (tb.tableDate == null) tb.tableDate = '';
  else tb.tableDate = toHijri(tb.tableDate);
  if (!tb.folderId && tb.folderId !== null) tb.folderId = null;
  if (!tb.createdAt) tb.createdAt = tb.updatedAt || Date.now();
  if (!tb.updatedAt) tb.updatedAt = Date.now();
  return tb;
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.tables)) {
        s.folders = s.folders || [];
        s.tables.forEach(migrateTable);
        s.theme = s.theme || 'light';
        s.lang = s.lang || 'en';
        s.statsOpen = s.statsOpen !== false;
        s.view = s.view || 'tables';
        s.searchQuery = s.searchQuery || '';
        s.activeFolderId = s.activeFolderId || null;
        s.dateFrom = s.dateFrom || '';
        s.dateTo = s.dateTo || '';
        s.numFilter = s.numFilter || '';
        s.searchMode = s.searchMode || 'all';
        s.disbSearch = s.disbSearch || '';
        s.statsDateFrom = s.statsDateFrom || '';
        s.statsDateTo = s.statsDateTo || '';
        s.monthlyDateFrom = s.monthlyDateFrom || '';
        s.monthlyDateTo = s.monthlyDateTo || '';
        if (!Array.isArray(s.donuts) || s.donuts.length === 0) {
          s.donuts = [{ id: uid(), kind: 'table' }, { id: uid(), kind: 'folder' }, { id: uid(), kind: 'all' }];
        }
        return s;
      }
    }
  } catch (e) { console.warn('v5 load failed', e); }

  // migrate from v4
  try {
    const raw = localStorage.getItem('TableStudio.v4');
    if (raw) {
      const s = JSON.parse(raw);
      if (s && Array.isArray(s.tables)) {
        const ns = defaultState();
        ns.theme = s.theme || 'light';
        ns.lang = s.lang || 'en';
        ns.statsOpen = s.statsOpen !== false;
        ns.view = s.view || 'tables';
        ns.activeId = s.activeId || null;
        ns.activeFolderId = s.activeFolderId || null;
        ns.folders = s.folders || [];
        ns.tables = s.tables.map(tb => {
          const nt = migrateTable(JSON.parse(JSON.stringify(tb)));
          nt.rowChecked = (nt.rows || []).map(() => false);
          nt.rowCheckedDate = (nt.rows || []).map(() => null);
          return nt;
        });
        ns.donuts = s.donuts || ns.donuts;
        ns.statsDateFrom = s.statsDateFrom || '';
        ns.statsDateTo = s.statsDateTo || '';
        saveState(ns);
        localStorage.removeItem('TableStudio.v4');
        return ns;
      }
    }
  } catch (e) { console.warn('migration failed', e); }

  // first run
  const s = defaultState();
  const folder = makeFolder('Sample folder');
  const demo = makeTable('Demo — Products', 'Demo — Products', folder.id);
  demo.columns = makeSlots();
  demo.rowChecked = [true, true, false, false, false];
  demo.rowCheckedDate = [new Date().toISOString().slice(0, 10), new Date().toISOString().slice(0, 10), null, null, null];
  // convert to hijri
  demo.rowCheckedDate = demo.rowCheckedDate.map(d => d ? toHijri(d) : null);
  demo.rows = [
    ['Apple', '1.20', '10', '12.00', demo.rowCheckedDate[0] || '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644'],
    ['Banana', '0.50', '24', '12.00', demo.rowCheckedDate[1] || '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644'],
    ['Orange', '0.80', '15', '12.00', '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644'],
    ['Mango', '2.00', '5', '10.00', '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644'],
    ['Grapes', '3.50', '8', '28.00', '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644']
  ];
  demo.colWidths = Array(5).fill(DEFAULT_COL_WIDTH);
  demo.rowHeights = demo.rows.map(() => DEFAULT_ROW_HEIGHT);
  demo.tableDate = new Date().toISOString().slice(0, 10);
  migrateTable(demo);
  s.folders = [folder];
  s.tables = [demo];
  s.activeId = demo.id;
  saveState(s);
  return s;
}

let saveTimer = null;
function saveState(s) {
  const st = s || state;
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(st));
    setStatus(t('allChangesSaved'));
  } catch (e) {
    setStatus(t('saveFailed'));
    toast(t('storageFull'), 'error');
  }
}
function scheduleSave() {
  setStatus(t('saving'));
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => saveState(), 300);
}

function setStatus(msg) {
  const el = document.getElementById('saveStatus');
  if (el) el.textContent = msg;
}

function uid() { return (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2); }

function makeFolder(name) { return { id: uid(), name: name || t('newFolder2'), createdAt: Date.now(), updatedAt: Date.now() }; }

function makeTable(name, headline, folderId, type) {
  type = type || 'orders';
  const columns = type === 'items'
    ? ['رقم البند','الصنف','الوحده','الكمية']
    : ['رقم الطلب','نوع الطلب','موقع الطلب','تاريخ استلام الطلب','تاريخ انجاز الطلب','نوع العطل','رقم البند'];
  let rows;
  let rowHeights;
  if (type === 'items') {
    rows = [];
    for (let i = 1; i <= 223; i++) {
      const r = Array(columns.length).fill('');
      r[0] = String(i);
      rows.push(r);
    }
    rowHeights = rows.map(() => DEFAULT_ROW_HEIGHT);
  } else {
    const defaultRow = ['', '', '', todayHijri(), '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644', '', ''];
    rows = [defaultRow];
    rowHeights = [DEFAULT_ROW_HEIGHT];
  }
  return {
    id: uid(),
    name: name || 'Untitled table',
    headline: headline || 'Untitled table',
    tableType: type,
    folderId: (folderId == null ? null : folderId),
    columns: columns,
    rowChecked: type === 'items' ? [] : [false],
    rowCheckedDate: type === 'items' ? [] : [null],
    rowNotes: rows.map(() => ''),
    colWidths: columns.map(() => DEFAULT_COL_WIDTH),
    rowHeights: rowHeights,
    tableDate: todayHijri(),
    rows: rows,
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
}

function activeTable() { return state.tables.find(tb => tb.id === state.activeId) || null; }
function folderById(id) { return state.folders.find(f => f.id === id) || null; }

/* ---------------------------------------------------------------------
   Helpers
   --------------------------------------------------------------------- */
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

function toast(msg, type) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast toast-' + (type || 'info');
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 3200);
}

function download(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
}

function sanitizeFile(name) { return (name || 'table').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'table'; }
function sanitizeSheetName(name) { let n = (name || 'Sheet1').replace(/[\\/?*\[\]:]/g, '').trim() || 'Sheet1'; return n.slice(0, 31); }
function fmtDate(ts) { return new Date(ts).toLocaleString(); }
function fmtDateShort(ts) { return new Date(ts).toLocaleDateString(); }
function gregorianToJD(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
function isHijriLeap(y) {
  const r = y % 30;
  return [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29].indexOf(r) !== -1;
}
function hijriYearDays(y) { return isHijriLeap(y) ? 355 : 354; }
function jdToHijri(jd) {
  // jd is integer noon; epoch 1948440 = 1 Muharram 1 AH
  let days = Math.floor(jd) - 1948440;
  if (days < 0) days = 0;
  // 30-year cycles
  const cycles = Math.floor(days / 10631);
  days -= cycles * 10631;
  let year = cycles * 30 + 1;
  // find year within cycle
  while (true) {
    const yd = hijriYearDays(year);
    if (days < yd) break;
    days -= yd;
    year++;
  }
  // find month within year
  const leap = isHijriLeap(year);
  let month = 1;
  for (let m = 1; m <= 12; m++) {
    const md = (m % 2 === 1) ? 30 : (m === 12 && leap) ? 30 : 29;
    if (days < md) break;
    days -= md;
    month++;
  }
  if (month > 12) month = 12;
  const day = days + 1;
  return year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}
function toHijri(str) {
  if (!str) return str;
  const m = String(str).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return str;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1900) return str; // already hijri or not a gregorian date
  try {
    const jd = gregorianToJD(y, mo, d);
    return jdToHijri(jd);
  } catch (e) { return str; }
}
function todayHijri() {
  const now = new Date();
  return toHijri(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0'));
}

/* =====================================================================
   Modal
   ===================================================================== */
function showModal(html) {
  const overlay = document.getElementById('modalOverlay');
  const body = document.getElementById('modalBody');
  body.innerHTML = html;
  overlay.classList.add('active');
}
function hideModal() { document.getElementById('modalOverlay').classList.remove('active'); }

function confirmDialog(message, onConfirm) {
  showModal('<h3>' + t('confirm') + '</h3><p>' + escapeHtml(message) + '</p>' +
    '<div class="modal-actions">' +
    '<button class="btn btn-ghost" id="modalCancel">' + t('cancel') + '</button>' +
    '<button class="btn btn-primary" id="modalConfirm">' + t('confirm') + '</button>' +
    '</div>');
  document.getElementById('modalCancel').onclick = hideModal;
  document.getElementById('modalConfirm').onclick = () => { hideModal(); onConfirm(); };
}

function promptDialog(title, defaultValue, onSubmit) {
  showModal('<h3>' + escapeHtml(title) + '</h3>' +
    '<input class="inline-input" id="modalInput" style="width:100%;padding:.5rem;" value="' + escapeHtml(defaultValue || '') + '" />' +
    '<div class="modal-actions">' +
    '<button class="btn btn-ghost" id="modalCancel">' + t('cancel') + '</button>' +
    '<button class="btn btn-primary" id="modalSubmit">' + t('ok') + '</button>' +
    '</div>');
  const inp = document.getElementById('modalInput');
  inp.focus(); inp.select();
  const submit = () => { const v = inp.value; hideModal(); onSubmit(v); };
  document.getElementById('modalCancel').onclick = hideModal;
  document.getElementById('modalSubmit').onclick = submit;
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); if (e.key === 'Escape') hideModal(); });
}

/* =====================================================================
   RENDER
   ===================================================================== */
function renderAll() {
  applyTheme();
  applyLang();
  renderFolders();
  renderSidebar();
  renderFolderSelect();
  if (state.view === 'stats') {
    renderStatsPage();
  } else if (state.view === 'monthly') {
    renderMonthlyPage();
  } else if (state.view === 'disbursement' || state.view === 'tables') {
    renderWorkspace();
  } else if (state.searchQuery || state.dateFrom || state.dateTo || state.numFilter) {
    renderSearchResults();
  } else {
    renderWorkspace();
  }
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  const btn = document.getElementById('btnTheme');
  if (btn) btn.innerHTML = state.theme === 'dark' ? '&#9788;' : '&#127769;';
  if (btn) btn.title = t('themeToggle');
}

/* -------------------- Folders -------------------- */
function renderFolders() {
  const list = document.getElementById('folderList');
  if (!list) return;
  list.innerHTML = '';

  const allItem = document.createElement('div');
  allItem.className = 'folder-item' + (state.activeFolderId === '__all__' ? ' active' : '');
  allItem.innerHTML = '<span class="fi-icon">&#128193;</span><span class="fi-name">' + t('allFolders') + '</span>';
  allItem.onclick = () => { state.activeFolderId = '__all__'; renderAll(); };
  list.appendChild(allItem);

  const noneItem = document.createElement('div');
  noneItem.className = 'folder-item' + (state.activeFolderId === null ? ' active' : '');
  noneItem.innerHTML = '<span class="fi-icon">&#128196;</span><span class="fi-name">' + t('uncategorized') + '</span>';
  noneItem.onclick = () => { state.activeFolderId = null; renderAll(); };
  list.appendChild(noneItem);

  state.folders.forEach(f => {
    const item = document.createElement('div');
    item.className = 'folder-item' + (state.activeFolderId === f.id ? ' active' : '');
    const count = state.tables.filter(tb => tb.folderId === f.id).length;
    item.innerHTML =
      '<span class="fi-icon">&#128193;</span>' +
      '<span class="fi-name">' + escapeHtml(f.name) + '</span>' +
      '<span class="sr-badge">' + count + '</span>' +
      '<span class="fi-actions">' +
        '<button class="icon-btn sm" title="' + t('rename') + '" data-act="rename">&#9998;</button>' +
        '<button class="icon-btn sm danger" title="' + t('delete') + '" data-act="del">&#128465;</button>' +
      '</span>';
    item.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (btn) {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === 'rename') {
          promptDialog(t('renameFolderPrompt'), f.name, (v) => {
            if (v && v.trim()) { f.name = v.trim(); f.updatedAt = Date.now(); saveState(); renderAll(); toast(t('renamed'), 'success'); }
          });
        } else if (act === 'del') {
          confirmDialog(t('deleteFolderConfirm').replace('{name}', f.name), () => {
            state.tables.forEach(tb => { if (tb.folderId === f.id) tb.folderId = null; });
            state.folders = state.folders.filter(x => x.id !== f.id);
            if (state.activeFolderId === f.id) state.activeFolderId = null;
            saveState(); renderAll(); toast(t('folderDeleted'), 'success');
          });
        }
        return;
      }
      state.activeFolderId = f.id;
      renderAll();
    });
    list.appendChild(item);
  });

  const heads = document.querySelectorAll('.sidebar-head span');
  if (heads[0]) heads[0].textContent = t('folders');
  if (heads[1]) heads[1].textContent = t('files');
}

function newFolder() {
  promptDialog(t('folderNamePrompt'), t('newFolder2'), (name) => {
    if (!name || !name.trim()) return;
    const f = makeFolder(name.trim());
    state.folders.unshift(f);
    state.activeFolderId = f.id;
    saveState();
    renderAll();
    toast(t('folderCreated'), 'success');
  });
}

/* -------------------- Sidebar tables -------------------- */
function visibleTables() {
  let tables = state.tables;
  if (state.activeFolderId === '__all__') {
    // keep all
  } else {
    tables = tables.filter(t => t.folderId === state.activeFolderId);
  }
  // filter by current view type
  if (state.view === 'tables') {
    tables = tables.filter(t => (t.tableType || 'orders') === 'orders');
  } else if (state.view === 'disbursement') {
    tables = tables.filter(t => t.tableType === 'items');
  }
  return tables;
}

function renderSidebar() {
  const list = document.getElementById('tableList');
  if (!list) return;
  list.innerHTML = '';

  let tables = visibleTables();
  if (tables.length === 0) {
    list.innerHTML = '<div class="empty">' + t('noFiles').replace('\n', '<br>') + '</div>';
    return;
  }

  tables.forEach(tb => {
    const item = document.createElement('div');
    item.className = 'table-item' + (tb.id === state.activeId ? ' active' : '');
    const checked = (tb.rowChecked || []).filter(Boolean).length;
    const total = (tb.rowChecked || []).length;
    item.innerHTML =
      '<div class="ti-main">' +
        '<div class="ti-name">' + escapeHtml(tb.name) + '</div>' +
        '<div class="ti-meta">' + tb.rows.length + ' ' + t('metaRows') + ' \u00b7 ' + tb.columns.length + ' ' + t('metaSlots') + ' \u00b7 ' +
          checked + '/' + total + ' ' + t('metaChecked') + '</div>' +
      '</div>' +
      '<div class="ti-actions">' +
        '<button class="icon-btn sm" title="' + t('rename') + '" data-act="rename">&#9998;</button>' +
        '<button class="icon-btn sm" title="' + t('duplicate') + '" data-act="dup">&#10540;</button>' +
        '<button class="icon-btn sm danger" title="' + t('delete') + '" data-act="del">&#128465;</button>' +
      '</div>';
    item.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (btn) {
        e.stopPropagation();
        const act = btn.dataset.act;
        if (act === 'rename') {
          promptDialog(t('renameTablePrompt'), tb.name, (v) => {
            if (v && v.trim()) { tb.name = v.trim(); tb.updatedAt = Date.now(); saveState(); renderAll(); toast(t('renamed'), 'success'); }
          });
        } else if (act === 'dup') {
          const c = JSON.parse(JSON.stringify(tb));
          c.id = uid();
          c.name = tb.name + ' copy';
          c.createdAt = Date.now();
          c.updatedAt = Date.now();
          state.tables.unshift(c);
          saveState();
          renderAll();
          toast(t('tableDuplicated'), 'success');
        } else if (act === 'del') {
          confirmDialog(t('deleteTableConfirm').replace('{name}', tb.name), () => {
            state.tables = state.tables.filter(x => x.id !== tb.id);
            if (state.activeId === tb.id) state.activeId = state.tables[0] ? state.tables[0].id : null;
            saveState();
            renderAll();
            toast(t('tableDeleted'), 'success');
          });
        }
        return;
      }
      state.view = 'tables';
      openTable(tb.id);
    });
    list.appendChild(item);
  });
}



/* -------------------- Folder select -------------------- */
function renderFolderSelect() {
  const sel = document.getElementById('folderSelect');
  if (!sel) return;
  const tb = activeTable();
  sel.innerHTML = '<option value="">' + t('uncategorized') + '</option>';
  state.folders.forEach(f => {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = f.name;
    sel.appendChild(opt);
  });
  if (tb) sel.value = tb.folderId || '';
}

/* -------------------- Workspace (table view) -------------------- */
function renderWorkspace() {
  const nv = document.getElementById('normalView');
  const sv = document.getElementById('searchView');
  const sp = document.getElementById('statsPageView');
  const mp = document.getElementById('monthlyPageView');
  if (sv) sv.hidden = true;
  if (sp) sp.hidden = true;
  if (mp) mp.hidden = true;
  if (nv) nv.hidden = false;

  const tb = activeTable();
  if (!tb) {
    nv.innerHTML =
      '<div class="empty-state">' +
        '<div class="empty-icon">&#9638;</div>' +
        '<h2>' + (state.view === 'disbursement' ? (t('disbursement') || 'Disbursement request') : t('noTable')) + '</h2>' +
        '<p>' + (state.view === 'disbursement' ? 'Create a disbursement table to start.' : t('noTableSub')) + '</p>' +
        '<button class="btn btn-primary" id="emptyNew">&#10010; ' + t('createTable') + '</button>' +
      '</div>';
    const b = document.getElementById('emptyNew');
    if (b) b.onclick = newTable;
    return;
  }

  if (!document.getElementById('headline')) {
    nv.innerHTML =
      '<div class="headline-row">' +
        '<input id="headline" class="headline" placeholder="' + t('headlinePlaceholder') + '" autocomplete="off" />' +
        '<div class="meta" id="meta"></div>' +
        '<div class="folder-assign"><label>' + t('folderLabel') + '</label><select id="folderSelect"></select></div>' +
      '</div>' +
      '<div class="date-row" id="tableDateRow">' +
        '<label>' + t('tableDate') + '</label>' +
        '<input type="text" id="tableDate" placeholder="YYYY-MM-DD (Hijri)" />' +
      '</div>' +
      '<div class="date-row" id="disbSearchRow">' +
        '<label>Search</label>' +
        '<input type="text" id="disbSearchInput" placeholder="Number (slot 1) or word (slot 2)…" />' +
      '</div>' +
      '<div class="grid-wrap" id="gridWrap"></div>';
    document.getElementById('headline').addEventListener('input', e => {
      const t2 = activeTable();
      if (!t2) return;
      t2.headline = e.target.value;
      t2.updatedAt = Date.now();
      scheduleSave();
    });
    document.getElementById('folderSelect').addEventListener('change', e => {
      const t2 = activeTable();
      if (!t2) return;
      t2.folderId = e.target.value || null;
      t2.updatedAt = Date.now();
      saveState();
      renderFolders();
      renderSidebar();
    });
    document.getElementById('tableDate').addEventListener('change', e => {
      const t2 = activeTable();
      if (!t2) return;
      t2.tableDate = e.target.value;
      t2.updatedAt = Date.now();
      scheduleSave();
    });
  }

  document.getElementById('headline').value = tb.headline;
  document.getElementById('headline').placeholder = t('headlinePlaceholder');
  if (PHONE_READ_ONLY) document.getElementById('headline').readOnly = true;
  if (!tb.tableDate) { tb.tableDate = todayHijri(); }
  document.getElementById('tableDate').value = tb.tableDate || '';
  if (PHONE_READ_ONLY) document.getElementById('tableDate').readOnly = true;
  updateMeta(tb);
  renderGrid(tb);
  renderFolderSelect();
  const sr = document.getElementById('disbSearchRow');
  if (sr) sr.style.display = (state.view !== 'disbursement') ? 'none' : '';
  const tr = document.getElementById('tableDateRow');
  if (tr) tr.style.display = (state.view === 'disbursement') ? 'none' : '';
  const di = document.getElementById('disbSearchInput');
  if (di) di.value = state.disbSearch || '';
}

function updateMeta(tb) {
  const el = document.getElementById('meta');
  if (!el) return;
  if (tb.tableType === 'items') {
    el.textContent = tb.rows.length + ' ' + t('metaRows') + ' \u00b7 ' + tb.columns.length + ' ' + t('metaSlots') + ' \u00b7 edited ' + fmtDateShort(tb.updatedAt);
    return;
  }
  const checked = (tb.rowChecked || []).filter(Boolean).length;
  const total = (tb.rowChecked || []).length;
  el.textContent = tb.rows.length + ' ' + t('metaRows') + ' \u00b7 ' + tb.columns.length + ' ' +
    t('metaSlots') + ' \u00b7 ' + checked + '/' + total + ' ' + t('metaChecked') + ' \u00b7 ' + t('metaEdited') + ' ' + fmtDateShort(tb.updatedAt);
}

function makeInput(cls, value) {
  const inp = document.createElement('input');
  inp.type = 'text';
  inp.className = cls;
  inp.value = value == null ? '' : value;
  inp.setAttribute('autocomplete', 'off');
  inp.setAttribute('spellcheck', 'false');
  if (PHONE_READ_ONLY) inp.readOnly = true;
  return inp;
}

const SLOT2_OPTIONS = ['تكييف','كهرباء','سباكة','حداده','نجارة','نظافة','مدني','زراعة','دهان','سلامة','اخرى'];

function renderGrid(tb) {
  const wrap = document.getElementById('gridWrap');
  wrap.innerHTML = '';

  const table = document.createElement('table');
  table.className = 'grid';

  const thead = document.createElement('thead');

  const htr = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className = 'rownum';
  if (tb.tableType !== 'items') {
    corner.innerHTML = '&#10003;';
    corner.style.fontSize = '.8rem';
  } else {
    corner.innerHTML = '#';
  }
  htr.appendChild(corner);

  tb.columns.forEach((col, c) => {
    const th = document.createElement('th');
    th.style.width = (tb.colWidths[c] || DEFAULT_COL_WIDTH) + 'px';
    const inp = makeInput('col-input', col);
    inp.addEventListener('input', () => {
      tb.columns[c] = inp.value;
      tb.updatedAt = Date.now();
      scheduleSave();
    });
    th.appendChild(inp);
    const handle = document.createElement('div');
    handle.className = 'col-resize-handle';
    handle.addEventListener('mousedown', (e) => startColResize(e, tb, c, th));
    th.appendChild(handle);
    htr.appendChild(th);
  });

  thead.appendChild(htr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  tb.rows.forEach((row, r) => {
    const tr = document.createElement('tr');
    if (tb.tableType !== 'items' && tb.rowChecked[r]) tr.classList.add('checked-row');
    tr.style.height = (tb.rowHeights[r] || DEFAULT_ROW_HEIGHT) + 'px';

    const rn = document.createElement('td');
    rn.className = 'rownum' + (tb.tableType !== 'items' && tb.rowChecked[r] ? ' checked' : '');
    if (tb.tableType !== 'items') {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'row-check';
      cb.checked = !!tb.rowChecked[r];
      if (PHONE_READ_ONLY) cb.disabled = true;
      cb.title = tb.rowChecked[r] && tb.rowCheckedDate[r] ? (t('checkedOn') + ': ' + tb.rowCheckedDate[r]) : '';
      cb.addEventListener('change', () => {
        if (cb.checked) {
          tb.rowChecked[r] = true;
          tb.rowCheckedDate[r] = todayHijri();
          if (tb.columns.length >= 5) row[4] = todayHijri();
          rn.className = 'rownum checked';
          tr.classList.add('checked-row');
          cb.title = t('checkedOn') + ': ' + tb.rowCheckedDate[r];
          const cellInp = document.querySelector('#gridWrap input.cell-input[data-r="' + r + '"][data-c="4"]');
          if (cellInp) cellInp.value = row[4];
          tb.updatedAt = Date.now();
          scheduleSave();
          updateMeta(tb);
          renderSidebar();
          renderStatsPageIfVisible();
        } else {
          const dateStr = tb.rowCheckedDate[r] || '';
          const msg = t('uncheckConfirm').replace('{date}', dateStr);
          confirmDialog(msg, () => {
            tb.rowChecked[r] = false;
            tb.rowCheckedDate[r] = null;
            if (tb.columns.length >= 5) row[4] = '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644';
            rn.className = 'rownum';
            tr.classList.remove('checked-row');
            cb.checked = false;
            cb.title = '';
            const cellInp2 = document.querySelector('#gridWrap input.cell-input[data-r="' + r + '"][data-c="4"]');
            if (cellInp2) cellInp2.value = (tb.columns.length >= 5 ? row[4] : '');
            tb.updatedAt = Date.now();
            scheduleSave();
            updateMeta(tb);
            renderSidebar();
            renderStatsPageIfVisible();
          });
          cb.checked = true;
        }
      });
      rn.appendChild(cb);
    }
    if (tb.rowNotes && tb.rowNotes[r] && String(tb.rowNotes[r]).trim()) {
      const noteBadge = document.createElement('span');
      noteBadge.textContent = '!';
      noteBadge.title = tb.rowNotes[r];
      noteBadge.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:#e74c3c;color:#fff;font-weight:800;font-size:11px;margin-left:2px;cursor:help;box-shadow:0 0 0 2px #fff;';
      rn.appendChild(noteBadge);
    }
    const rowHandle = document.createElement('div');
    rowHandle.className = 'row-resize-handle';
    rowHandle.addEventListener('mousedown', (e) => startRowResize(e, tb, r, tr));
    rn.appendChild(rowHandle);
    tr.appendChild(rn);

    if (!PHONE_READ_ONLY) {
      tr.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showRowContextMenu(e.clientX, e.clientY, r);
      });
    }

    tb.columns.forEach((col, c) => {
      const td = document.createElement('td');
      td.style.width = (tb.colWidths[c] || DEFAULT_COL_WIDTH) + 'px';
      if (tb.tableType !== 'items' && c === 1) {
        // slot 2: dropdown (orders tables only)
        const sel = document.createElement('select');
        sel.className = 'cell-select';
        if (PHONE_READ_ONLY) sel.disabled = true;
        SLOT2_OPTIONS.forEach(opt => {
          const o = document.createElement('option');
          o.value = opt;
          o.textContent = opt;
          if (row[c] === opt) o.selected = true;
          sel.appendChild(o);
        });
        if (row[c] && !SLOT2_OPTIONS.includes(row[c])) {
          const o = document.createElement('option');
          o.value = row[c];
          o.textContent = row[c];
          o.selected = true;
          sel.appendChild(o);
        }
        if (!row[c]) {
          const o = document.createElement('option');
          o.value = '';
          o.textContent = '\u2014';
          if (sel.selectedIndex < 0) o.selected = true;
          sel.insertBefore(o, sel.firstChild);
        }
        sel.addEventListener('change', () => {
          row[c] = sel.value;
          tb.updatedAt = Date.now();
          scheduleSave();
        });
        td.appendChild(sel);
      } else {
        const inp = makeInput('cell-input', row[c]);
        inp.dataset.r = r;
        inp.dataset.c = c;
        inp.addEventListener('input', () => {
          row[c] = inp.value;
          tb.updatedAt = Date.now();
          scheduleSave();
        });
        inp.addEventListener('keydown', e => gridKey(e, inp));
        td.appendChild(inp);
      }
      tr.appendChild(td);
    });

    // disbursement search filter
    if (state.view === 'disbursement') {
      const q = (state.disbSearch || '').trim();
      if (q) {
        const isNum = /^\d+$/.test(q);
        let show = false;
        if (isNum) {
          show = String(row[0] || '').includes(q);
        } else {
          show = String(row[1] || '').toLowerCase().includes(q.toLowerCase());
        }
        if (!show) tr.style.display = 'none';
      }
    }
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);

  if (!PHONE_READ_ONLY) {
    const addRow = document.createElement('button');
    addRow.className = 'add-row';
    addRow.textContent = t('addRow');
    addRow.addEventListener('click', addRowToTable);
    wrap.appendChild(addRow);

    const sortBtn = document.createElement('button');
    sortBtn.className = 'add-row';
    sortBtn.style.marginLeft = '8px';
    sortBtn.textContent = '\u2195 Sort rows';
    sortBtn.addEventListener('click', () => {
      const tb2 = activeTable();
      if (!tb2) return;
      sortRows(tb2);
      tb2.updatedAt = Date.now();
      saveState();
      renderGrid(tb2);
      toast('Rows sorted', 'success');
    });
    wrap.appendChild(sortBtn);
  }
}

/* -------------------- Resize helpers -------------------- */
function startColResize(e, tb, c, th) {
  e.preventDefault();
  e.stopPropagation();
  const startX = e.clientX;
  const startW = tb.colWidths[c] || DEFAULT_COL_WIDTH;
  const onMove = (ev) => {
    const newW = Math.max(60, startW + (ev.clientX - startX));
    tb.colWidths[c] = newW;
    th.style.width = newW + 'px';
    // update all cells in column
    document.querySelectorAll('#gridWrap tr').forEach(tr => {
      const cell = tr.children[c + 1];
      if (cell) cell.style.width = newW + 'px';
    });
  };
  const onUp = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    tb.updatedAt = Date.now();
    scheduleSave();
  };
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}

function startRowResize(e, tb, r, tr) {
  e.preventDefault();
  e.stopPropagation();
  const startY = e.clientY;
  const startH = tb.rowHeights[r] || DEFAULT_ROW_HEIGHT;
  const onMove = (ev) => {
    const newH = Math.max(24, startH + (ev.clientY - startY));
    tb.rowHeights[r] = newH;
    tr.style.height = newH + 'px';
  };
  const onUp = () => {
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', onUp);
    tb.updatedAt = Date.now();
    scheduleSave();
  };
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onUp);
}

/* -------------------- Grid editing -------------------- */
function gridKey(e, inp) {
  const tb = activeTable();
  if (!tb) return;
  const r = +inp.dataset.r;
  const c = +inp.dataset.c;
  const val = inp.value;
  switch (e.key) {
    case 'Enter': e.preventDefault(); moveFocus(e.shiftKey ? r - 1 : r + 1, c); break;
    case 'Tab': e.preventDefault(); moveFocus(r, c + (e.shiftKey ? -1 : 1)); break;
    case 'ArrowDown': e.preventDefault(); moveFocus(r + 1, c); break;
    case 'ArrowUp': e.preventDefault(); moveFocus(r - 1, c); break;
    case 'ArrowRight': if (inp.selectionStart === val.length) { e.preventDefault(); moveFocus(r, c + 1); } break;
    case 'ArrowLeft': if (inp.selectionStart === 0) { e.preventDefault(); moveFocus(r, c - 1); } break;
  }
}

function moveFocus(r, c) {
  const tb = activeTable();
  if (!tb) return;
  r = Math.max(0, Math.min(r, tb.rows.length - 1));
  c = Math.max(0, Math.min(c, tb.columns.length - 1));
  const inp = document.querySelector('#gridWrap input.cell-input[data-r="' + r + '"][data-c="' + c + '"]');
  if (inp) { inp.focus(); inp.select(); }
}

function addRowToTable() {
  const tb = activeTable();
  if (!tb) return;
  if (tb.rows.length >= MAX_ROWS) { toast(t('rowLimit'), 'error'); return; }
  const newRow = Array(tb.columns.length).fill('');
  if (tb.tableType !== 'items') {
    newRow[0] = String(nextOrderNumber(tb));
    newRow[3] = tb.tableDate || todayHijri();
    newRow[4] = '\u0642\u064A\u062F \u0627\u0644\u0639\u0645\u0644';
  }
  tb.rows.push(newRow);
  if (tb.tableType !== 'items') {
    tb.rowChecked.push(false);
    tb.rowCheckedDate.push(null);
    if (!Array.isArray(tb.rowNotes)) tb.rowNotes = [];
    tb.rowNotes.push('');
  }
  tb.rowHeights.push(DEFAULT_ROW_HEIGHT);
  tb.updatedAt = Date.now();
  renderGrid(tb);
  scheduleSave();
  const inp = document.querySelector('#gridWrap input.cell-input[data-r="' + (tb.rows.length - 1) + '"][data-c="0"]');
  if (inp) inp.focus();
}

function nextOrderNumber(tb) {
  // number after the last row's number
  if (tb.rows.length > 0) {
    const last = tb.rows[tb.rows.length - 1];
    const n = numericValue(last[0]);
    if (n != null) return n + 1;
  }
  let max = 0;
  tb.rows.forEach(r => { const n = numericValue(r[0]); if (n != null && n > max) max = n; });
  return max + 1;
}

function removeRow(r) {
  const tb = activeTable();
  if (!tb) return;
  tb.rows.splice(r, 1);
  if (tb.tableType !== 'items') {
    tb.rowChecked.splice(r, 1);
    tb.rowCheckedDate.splice(r, 1);
    if (Array.isArray(tb.rowNotes)) tb.rowNotes.splice(r, 1);
  }
  tb.rowHeights.splice(r, 1);
  if (tb.rows.length === 0) {
    tb.rows.push(Array(tb.columns.length).fill(''));
    if (tb.tableType !== 'items') {
      tb.rowChecked.push(false);
      tb.rowCheckedDate.push(null);
    }
    tb.rowHeights.push(DEFAULT_ROW_HEIGHT);
  }
  tb.updatedAt = Date.now();
  renderGrid(tb);
  scheduleSave();
}

function numericValue(str) {
  if (str == null) return null;
  let s = String(str).trim();
  if (s === '') return null;
  s = s.replace(/[\u20ac$\u00a3\u00a5]/g, '').replace(/,/g, '').replace(/%/g, '');
  const n = Number(s);
  return isNaN(n) ? null : n;
}

function sortRows(tb) {
  if (!tb || !tb.rows) return;
  const paired = tb.rows.map((row, i) => ({
    row: row,
    checked: (tb.rowChecked || [])[i],
    checkedDate: (tb.rowCheckedDate || [])[i],
    height: (tb.rowHeights || [])[i],
    note: (tb.rowNotes || [])[i]
  }));
  paired.sort((a, b) => {
    const na = numericValue(a.row[0]);
    const nb = numericValue(b.row[0]);
    const va = (na == null || na === '') ? Infinity : na;
    const vb = (nb == null || nb === '') ? Infinity : nb;
    return va - vb;
  });
  tb.rows = paired.map(p => p.row);
  tb.rowChecked = paired.map(p => p.checked == null ? false : p.checked);
  tb.rowCheckedDate = paired.map(p => p.checkedDate == null ? null : p.checkedDate);
  tb.rowHeights = paired.map(p => p.height == null ? DEFAULT_ROW_HEIGHT : p.height);
  tb.rowNotes = paired.map(p => p.note == null ? '' : p.note);
}

/* =====================================================================
   ROW CONTEXT MENU (right-click to delete row)
   ===================================================================== */
function showRowContextMenu(x, y, rowIndex) {
  let menu = document.getElementById('rowContextMenu');
  if (!menu) {
    menu = document.createElement('div');
    menu.id = 'rowContextMenu';
    menu.className = 'context-menu';
    menu.innerHTML = '<button class="ctx-item" data-act="note"></button><button class="ctx-item" data-act="delete"></button>';
    document.body.appendChild(menu);
    menu.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) { hideRowContextMenu(); return; }
      const r = parseInt(menu.dataset.row, 10);
      if (btn.dataset.act === 'note') {
        if (!isNaN(r)) {
          const tb = activeTable();
          if (tb && Array.isArray(tb.rowNotes)) {
            promptDialog('تنبية', tb.rowNotes[r] || '', (v) => {
              tb.rowNotes[r] = (v || '').trim();
              tb.updatedAt = Date.now();
              saveState();
              renderGrid(tb);
              toast('تم حفظ التنبية', 'success');
            });
          }
        }
      } else if (btn.dataset.act === 'delete') {
        if (!isNaN(r)) removeRow(r);
      }
      hideRowContextMenu();
    });
  }
  menu.dataset.row = rowIndex;
  const tb = activeTable();
  const isItems = !!(tb && tb.tableType === 'items');
  const btns = menu.querySelectorAll('button');
  btns.forEach(b => {
    if (b.dataset.act === 'note') {
      b.style.display = isItems ? 'none' : '';
      b.textContent = 'تنبية';
    } else if (b.dataset.act === 'delete') {
      b.textContent = t('delete') + ' row';
    }
  });
  // keep within viewport
  const mw = 160, mh = 40;
  const left = Math.min(x, window.innerWidth - mw - 8);
  const top = Math.min(y, window.innerHeight - mh - 8);
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
  menu.hidden = false;
}
function hideRowContextMenu() {
  const m = document.getElementById('rowContextMenu');
  if (m) m.hidden = true;
}
function donutData(donut) {
  const tb = activeTable();
  if (donut.kind === 'table') {
    if (!tb) return { checked: 0, total: 0, label: t('statThisTable') };
    const c = (tb.rowChecked || []).filter(Boolean).length;
    return { checked: c, total: (tb.rowChecked || []).length, label: t('statThisTable') };
  }
  if (donut.kind === 'folder') {
    const folderTables = (state.activeFolderId && state.activeFolderId !== '__all__')
      ? state.tables.filter(tb2 => tb2.folderId === state.activeFolderId)
      : state.tables;
    let c = 0, tot = 0;
    folderTables.forEach(tb2 => { c += (tb2.rowChecked || []).filter(Boolean).length; tot += (tb2.rowChecked || []).length; });
    const label = (state.activeFolderId && state.activeFolderId !== '__all__') ? t('statThisFolder') : t('statAllData');
    return { checked: c, total: tot, label };
  }
  if (donut.kind === 'all') {
    let c = 0, tot = 0;
    state.tables.forEach(tb2 => { c += (tb2.rowChecked || []).filter(Boolean).length; tot += (tb2.rowChecked || []).length; });
    return { checked: c, total: tot, label: t('statAllData') };
  }
  if (donut.kind === 'tableSpecific' && donut.tableId) {
    const tb2 = state.tables.find(x => x.id === donut.tableId);
    if (!tb2) return { checked: 0, total: 0, label: t('statistics') };
    const c = (tb2.rowChecked || []).filter(Boolean).length;
    return { checked: c, total: (tb2.rowChecked || []).length, label: tb2.name };
  }
  return { checked: 0, total: 0, label: t('statistics') };
}

function donutSVGInner(checked, total, size) {
  size = size || 96;
  const r = Math.round(size * 0.35);
  const cx = size / 2, cy = size / 2;
  const circ = 2 * Math.PI * r;
  const frac = total > 0 ? checked / total : 0;
  const dash = frac * circ;
  const pct = Math.round(frac * 100);
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--unchecked)" stroke-width="' + Math.round(size*0.11) + '" />' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--checked)" stroke-width="' + Math.round(size*0.11) + '" ' +
        'stroke-dasharray="' + dash.toFixed(2) + ' ' + circ.toFixed(2) + '" stroke-linecap="round" ' +
        'transform="rotate(-90 ' + cx + ' ' + cy + ')" />' +
      '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" dominant-baseline="central" ' +
        'font-size="' + Math.round(size*0.18) + '" font-weight="800" fill="var(--text)">' + pct + '%</text>' +
    '</svg>';
}

function renderStats() {
  const panel = document.getElementById('statsPanel');
  if (!panel) return;
  const tb = activeTable();
  if (!tb) { panel.innerHTML = ''; return; }
  if (tb.tableType === 'items') {
    panel.innerHTML = '<div class="sr-empty">' + t('noStats') + '</div>';
    return;
  }

  if (!state.statsOpen) {
    panel.classList.add('collapsed');
    panel.innerHTML = '<button class="stats-toggle" id="statsToggle">' + t('showStats') + '</button>';
    const b = document.getElementById('statsToggle');
    if (b) b.onclick = () => { state.statsOpen = true; saveState(); renderStats(); };
    return;
  }

  panel.classList.remove('collapsed');

  const checked = (tb.rowChecked || []).filter(Boolean).length;
  const total = (tb.rowChecked || []).length;
  const unchecked = total - checked;

  panel.innerHTML =
    '<div class="stats-head"><h3>' + t('statsCircular') + '</h3>' +
      '<button class="icon-btn sm" id="statsHide" title="' + t('hideStats') + '">&#8211;</button></div>' +
    '<div class="circular-row">' +
      '<div class="donut-card">' +
        donutSVGInner(checked, total) +
        '<div class="donut-title">' + t('statThisTable') + '</div>' +
        '<div class="donut-legend">' + checked + ' ' + t('checked') + ' / ' + unchecked + ' ' + t('unchecked') + '</div>' +
      '</div>' +
    '</div>';

  const hide = document.getElementById('statsHide');
  if (hide) hide.onclick = () => { state.statsOpen = false; saveState(); renderStats(); };
}

function renderStatsPageIfVisible() {
  if (state.view === 'stats') renderStatsPage();
}
function showRowsByStatus(wantChecked) {
  // gather rows from filtered tables
  const df = state.statsDateFrom || '';
  const dt = state.statsDateTo || '';
  function inRange(tb) {
    const ts = tb.tableDate ? new Date(tb.tableDate + 'T00:00:00').getTime() : tb.updatedAt;
    if (df) { const from = new Date(df + 'T00:00:00').getTime(); if (ts < from) return false; }
    if (dt) { const to = new Date(dt + 'T23:59:59').getTime(); if (ts > to) return false; }
    return true;
  }
  const rows = [];
  state.tables.filter(inRange).forEach(tb => {
    tb.rows.forEach((row, i) => {
      const isChecked = !!tb.rowChecked[i];
      if (wantChecked === null || isChecked === wantChecked) {
        rows.push({ tableId: tb.id, tableName: tb.name, rowIndex: i, slot1: row[0] || '', slot5: row[4] || '', checked: isChecked });
      }
    });
  });

  const title = wantChecked === null ? t('totalOrder') : (wantChecked ? t('completed') : t('unfinished'));
  let body = '<h3>' + title + ' (' + rows.length + ')</h3>';
  if (rows.length === 0) {
    body += '<p class="sr-empty">' + t('noData') + '</p>';
  } else {
    body += '<div class="row-list">';
    rows.forEach(r => {
      body += '<div class="sr-item row-list-item" data-table="' + escapeHtml(r.tableId) + '" data-row="' + r.rowIndex + '">' +
        '<span class="sr-icon">&#128203;</span>' +
        '<div class="sr-main"><div class="sr-name">' + escapeHtml(r.slot1 || ('Row ' + (r.rowIndex + 1))) + '</div>' +
        '<div class="sr-sub">' + escapeHtml(makeSlots()[4]) + ': ' + escapeHtml(r.slot5 || '\u2014') + ' \u00b7 ' + escapeHtml(r.tableName) + '</div></div>' +
        '<span class="sr-badge">' + (r.checked ? t('checked') : t('unchecked')) + '</span></div>';
    });
    body += '</div>';
  }
  showModal(body + '<div class="modal-actions"><button class="btn btn-ghost" id="modalClose2">' + t('close') + '</button></div>');
  document.getElementById('modalClose2').onclick = hideModal;
  document.getElementById('modalOverlay').querySelectorAll('.row-list-item').forEach(el => {
    el.addEventListener('click', () => {
      const tableId = el.dataset.table;
      const rowIndex = +el.dataset.row;
      hideModal();
      state.view = 'tables';
      openTable(tableId);
      setTimeout(() => {
        const cell = document.querySelector('#gridWrap input.cell-input[data-r="' + rowIndex + '"][data-c="0"]');
        if (cell) { cell.focus(); cell.select(); }
        const tr = document.querySelectorAll('#gridWrap tbody tr')[rowIndex];
        if (tr) tr.scrollIntoView({ block: 'center' });
      }, 100);
    });
  });
}

/* =====================================================================
   STATISTICS PAGE
   ===================================================================== */
function renderStatsPage() {
  const nv = document.getElementById('normalView');
  const sv = document.getElementById('searchView');
  const sp = document.getElementById('statsPageView');
  const mp = document.getElementById('monthlyPageView');
  if (nv) nv.hidden = true;
  if (sv) sv.hidden = true;
  if (mp) mp.hidden = true;
  if (sp) sp.hidden = false;

  // date filter from state (reuse dateFrom/dateTo)
  const df = state.statsDateFrom || '';
  const dt = state.statsDateTo || '';

  // filter tables by date
  function inStatsRange(tb) {
    const ts = tb.tableDate ? new Date(tb.tableDate + 'T00:00:00').getTime() : tb.updatedAt;
    if (df) { const from = new Date(df + 'T00:00:00').getTime(); if (ts < from) return false; }
    if (dt) { const to = new Date(dt + 'T23:59:59').getTime(); if (ts > to) return false; }
    return true;
  }
  const includedTables = state.tables.filter(inStatsRange).filter(tb => (tb.tableType || 'orders') !== 'items');

  // Group rows by slot 0 value across included tables
  const groups = {};
  let totalRows = 0, totalChecked = 0, totalUnchecked = 0;
  includedTables.forEach(tb => {
    tb.rows.forEach((row, i) => {
      const val = (row[0] || '').trim();
      if (val === '') return;
      totalRows++;
      const isChecked = !!tb.rowChecked[i];
      if (isChecked) totalChecked++; else totalUnchecked++;
      if (!groups[val]) groups[val] = { checked: 0, unchecked: 0 };
      if (isChecked) groups[val].checked++; else groups[val].unchecked++;
    });
  });

  let groupRows = Object.keys(groups).map(v => {
    const g = groups[v];
    return '<tr><td>' + escapeHtml(v) + '</td><td class="num">' + g.checked + '</td><td class="num">' + g.unchecked + '</td><td class="num">' + (g.checked + g.unchecked) + '</td></tr>';
  }).join('');

  // per-table summary
  let tableRows = includedTables.map(tb => {
    const c = (tb.rowChecked || []).filter(Boolean).length;
    const tot = (tb.rowChecked || []).length;
    const folder = tb.folderId ? folderById(tb.folderId) : null;
    return '<tr><td>' + escapeHtml(tb.name) + '</td><td>' + escapeHtml(folder ? folder.name : t('uncategorized')) + '</td><td class="num">' + c + '</td><td class="num">' + (tot - c) + '</td><td class="num">' + tot + '</td></tr>';
  }).join('');

  const donutsHtml = '<div class="donut-card big">' +
    donutSVGInner(totalChecked, totalRows, 200) +
    '<div class="donut-title">' + t('statsCircular') + '</div>' +
    '<div class="donut-legend">' + totalChecked + ' ' + t('checked') + ' / ' + totalUnchecked + ' ' + t('unchecked') + ' \u00b7 ' + totalRows + ' ' + t('total') + '</div>' +
    '</div>';

  // summary cards (clickable)
  const summaryHtml = '' +
    '<div class="summary-row">' +
      '<div class="summary-card clickable" id="sumTotal"><div class="sc-num">' + totalRows + '</div><div class="sc-label">' + t('totalOrder') + '</div></div>' +
      '<div class="summary-card checked clickable" id="sumChecked"><div class="sc-num">' + totalChecked + '</div><div class="sc-label">' + t('completed') + '</div></div>' +
      '<div class="summary-card unchecked clickable" id="sumUnchecked"><div class="sc-num">' + totalUnchecked + '</div><div class="sc-label">' + t('unfinished') + '</div></div>' +
    '</div>';

  sp.innerHTML =
    '<div class="stats-page">' +
      '<div class="sp-head">' +
        '<h2>' + t('statsPageTitle') + '</h2>' +
        '<div style="display:flex;gap:.4rem;">' +
          '<button class="btn btn-ghost sm" id="printStatsBtn">' + t('print') + '</button>' +
          '<button class="btn btn-ghost sm" id="backToTablesBtn">' + t('backToTables') + '</button>' +
        '</div>' +
      '</div>' +
      '<p class="sp-sub">' + t('statsPageSub') + '</p>' +
      // date filter
      '<div class="stats-filter">' +
        '<label>' + t('dateFrom') + ' <input type="date" id="statsDateFrom" value="' + escapeHtml(df) + '"></label>' +
        '<label>' + t('dateTo') + ' <input type="date" id="statsDateTo" value="' + escapeHtml(dt) + '"></label>' +
        '<button class="btn btn-ghost sm" id="statsFilterApply">' + t('searchAll').replace('All','Apply') + '</button>' +
        '<button class="btn btn-ghost sm" id="statsFilterClear">' + t('clearFilters') + '</button>' +
      '</div>' +
      summaryHtml +
      '<div class="circular-row centered">' + (donutsHtml || '<div class="sr-empty">' + t('noStats') + '</div>') + '</div>' +
      '<h3 style="margin-top:1rem;">' + escapeHtml(activeTable() ? activeTable().columns[0] : 'Slot 1') + ' \u2014 ' + t('value') + '</h3>' +
      '<table class="stats-table"><thead><tr><th>' + t('value') + '</th><th class="num">' + t('completed') + '</th><th class="num">' + t('unfinished') + '</th><th class="num">' + t('totalOrder') + '</th></tr></thead>' +
        '<tbody>' + (groupRows || '<tr><td colspan="4" class="sr-empty">' + t('noData') + '</td></tr>') + '</tbody></table>' +
      '<h3 style="margin-top:1rem;">' + t('allTables') + '</h3>' +
      '<table class="stats-table"><thead><tr><th>' + t('files') + '</th><th>' + t('folders') + '</th><th class="num">' + t('completed') + '</th><th class="num">' + t('unfinished') + '</th><th class="num">' + t('totalOrder') + '</th></tr></thead>' +
        '<tbody>' + (tableRows || '<tr><td colspan="5" class="sr-empty">' + t('noData') + '</td></tr>') + '</tbody></table>' +
    '</div>';

  const backBtn = document.getElementById('backToTablesBtn');
  if (backBtn) backBtn.onclick = () => { state.view = 'tables'; renderAll(); };
  const printBtn = document.getElementById('printStatsBtn');
  if (printBtn) printBtn.onclick = () => printStatsPage();
  const applyBtn = document.getElementById('statsFilterApply');
  if (applyBtn) applyBtn.onclick = () => {
    state.statsDateFrom = document.getElementById('statsDateFrom').value || '';
    state.statsDateTo = document.getElementById('statsDateTo').value || '';
    renderStatsPage();
  };
  const clearBtn = document.getElementById('statsFilterClear');
  if (clearBtn) clearBtn.onclick = () => {
    state.statsDateFrom = '';
    state.statsDateTo = '';
    renderStatsPage();
  };
  // clickable summary cards
  const sc = document.getElementById('sumChecked');
  if (sc) sc.onclick = () => showRowsByStatus(true);
  const su = document.getElementById('sumUnchecked');
  if (su) su.onclick = () => showRowsByStatus(false);
  const st = document.getElementById('sumTotal');
  if (st) st.onclick = () => showRowsByStatus(null);
}

/* =====================================================================
   MONTHLY TABLES PAGE
   ===================================================================== */
const MONTHLY_TYPES = ['تكييف','كهرباء','سباكة','حداده','نجارة','نظافة','مدني','زراعة','دهان','سلامة','اخرى'];

function renderMonthlyPage() {
  const nv = document.getElementById('normalView');
  const sv = document.getElementById('searchView');
  const sp = document.getElementById('statsPageView');
  const mp = document.getElementById('monthlyPageView');
  if (nv) nv.hidden = true;
  if (sv) sv.hidden = true;
  if (sp) sp.hidden = true;
  if (!mp) return;
  mp.hidden = false;

  const df = state.monthlyDateFrom || '';
  const dt = state.monthlyDateTo || '';

  function inRange(tb) {
    const ts = tb.tableDate ? new Date(tb.tableDate + 'T00:00:00').getTime() : tb.updatedAt;
    // For hijri strings, compare as strings (lexicographic works for ISO)
    if (df && tb.tableDate) { if (tb.tableDate < df) return false; }
    if (dt && tb.tableDate) { if (tb.tableDate > dt) return false; }
    if (!tb.tableDate) {
      if (df) { const from = new Date(df + 'T00:00:00').getTime(); if (ts < from) return false; }
      if (dt) { const to = new Date(dt + 'T23:59:59').getTime(); if (ts > to) return false; }
    }
    return true;
  }
  const included = state.tables.filter(inRange).filter(tb => (tb.tableType || 'orders') !== 'items');

  // week index from a hijri date string (day of month)
  function weekOf(dateStr) {
    const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return 0;
    const day = +m[3];
    if (day <= 7) return 0;
    if (day <= 14) return 1;
    if (day <= 21) return 2;
    return 3;
  }
  const WEEK_LABELS = ['الأسبوع 1', 'الأسبوع 2', 'الأسبوع 3', 'الأسبوع 4'];

  // counts[week][typeIndex]
  const completedCounts = [MONTHLY_TYPES.map(() => 0), MONTHLY_TYPES.map(() => 0), MONTHLY_TYPES.map(() => 0), MONTHLY_TYPES.map(() => 0)];
  const unfinishedCounts = [MONTHLY_TYPES.map(() => 0), MONTHLY_TYPES.map(() => 0), MONTHLY_TYPES.map(() => 0), MONTHLY_TYPES.map(() => 0)];
  const completedWeekTotal = [0,0,0,0];
  const unfinishedWeekTotal = [0,0,0,0];
  let completedTotal = 0, unfinishedTotal = 0;

  included.forEach(tb => {
    tb.rows.forEach((row, i) => {
      const type = (row[1] || '').trim();
      const idx = MONTHLY_TYPES.indexOf(type);
      // completed rows registered by slot 5 date (تاريخ انجاز الطلب); unfinished by received date
      const dateStr = tb.rowChecked[i]
        ? (row[4] || tb.rowCheckedDate[i] || row[3] || tb.tableDate || '')
        : (row[3] || tb.tableDate || '');
      const w = weekOf(dateStr);
      const isChecked = !!tb.rowChecked[i];
      if (isChecked) {
        completedTotal++;
        completedWeekTotal[w]++;
        if (idx >= 0) completedCounts[w][idx]++;
      } else {
        unfinishedTotal++;
        unfinishedWeekTotal[w]++;
        if (idx >= 0) unfinishedCounts[w][idx]++;
      }
    });
  });

  // totals per type across weeks
  const completedTypeTotal = MONTHLY_TYPES.map((_, i) => completedCounts.reduce((s, w) => s + w[i], 0));
  const unfinishedTypeTotal = MONTHLY_TYPES.map((_, i) => unfinishedCounts.reduce((s, w) => s + w[i], 0));

  function buildTable(title, weekCounts, weekTotals, typeTotals, grandTotal, color) {
    let rowsHtml = '';
    for (let w = 0; w < 4; w++) {
      const cells = MONTHLY_TYPES.map((ty, i) => '<td class="num">' + weekCounts[w][i] + '</td>').join('');
      rowsHtml += '<tr><td style="font-weight:700;">' + WEEK_LABELS[w] + '</td>' + cells + '<td class="num" style="font-weight:700;">' + weekTotals[w] + '</td></tr>';
    }
    // total row
    const totalCells = MONTHLY_TYPES.map((ty, i) => '<td class="num" style="font-weight:800;">' + typeTotals[i] + '</td>').join('');
    rowsHtml += '<tr style="background:var(--surface-2);"><td style="font-weight:800;">' + t('total') + ' / المجموع</td>' + totalCells + '<td class="num" style="font-weight:800;color:' + color + ';">' + grandTotal + '</td></tr>';
    return '<div class="monthly-table-wrap">' +
      '<h3>' + escapeHtml(title) + '</h3>' +
      '<table class="stats-table"><thead><tr><th></th>' +
        MONTHLY_TYPES.map(ty => '<th>' + escapeHtml(ty) + '</th>').join('') +
        '<th class="num">' + t('total') + '</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
      '</div>';
  }

  mp.innerHTML =
    '<div class="stats-page">' +
      '<div class="sp-head">' +
        '<h2>' + (t('monthlyTables') || 'Monthly tables') + '</h2>' +
        '<div style="display:flex;gap:.4rem;">' +
          '<button class="btn btn-ghost sm" id="printMonthlyBtn">' + t('print') + '</button>' +
          '<button class="btn btn-ghost sm" id="backToTablesBtn2">' + t('backToTables') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="stats-filter">' +
        '<label>' + t('dateFrom') + ' <input type="text" id="monthlyDateFrom" placeholder="YYYY-MM-DD (Hijri)" value="' + escapeHtml(df) + '"></label>' +
        '<label>' + t('dateTo') + ' <input type="text" id="monthlyDateTo" placeholder="YYYY-MM-DD (Hijri)" value="' + escapeHtml(dt) + '"></label>' +
        '<button class="btn btn-ghost sm" id="monthlyFilterApply">' + t('searchAll').replace('All','Apply') + '</button>' +
        '<button class="btn btn-ghost sm" id="monthlyFilterClear">' + t('clearFilters') + '</button>' +
      '</div>' +
      buildTable(t('completed') + ' ' + t('rows'), completedCounts, completedWeekTotal, completedTypeTotal, completedTotal, 'var(--checked)') +
      buildTable(t('unfinished') + ' ' + t('rows'), unfinishedCounts, unfinishedWeekTotal, unfinishedTypeTotal, unfinishedTotal, 'var(--danger)') +
      '<div class="summary-row" style="margin-top:1rem;">' +
        '<div class="summary-card"><div class="sc-num">' + (completedTotal + unfinishedTotal) + '</div><div class="sc-label">' + t('total') + ' ' + t('rows') + '</div></div>' +
        '<div class="summary-card checked"><div class="sc-num">' + completedTotal + '</div><div class="sc-label">' + t('completed') + '</div></div>' +
        '<div class="summary-card unchecked"><div class="sc-num">' + unfinishedTotal + '</div><div class="sc-label">' + t('unfinished') + '</div></div>' +
      '</div>' +
    '</div>';

  const backBtn = document.getElementById('backToTablesBtn2');
  if (backBtn) backBtn.onclick = () => { state.view = 'tables'; renderAll(); };
  const printBtn = document.getElementById('printMonthlyBtn');
  if (printBtn) printBtn.onclick = () => printMonthlyPage();
  const applyBtn = document.getElementById('monthlyFilterApply');
  if (applyBtn) applyBtn.onclick = () => {
    state.monthlyDateFrom = document.getElementById('monthlyDateFrom').value || '';
    state.monthlyDateTo = document.getElementById('monthlyDateTo').value || '';
    renderMonthlyPage();
  };
  const clearBtn = document.getElementById('monthlyFilterClear');
  if (clearBtn) clearBtn.onclick = () => {
    state.monthlyDateFrom = '';
    state.monthlyDateTo = '';
    renderMonthlyPage();
  };
}
function newTable() {
  const type = (state.view === 'disbursement') ? 'items' : 'orders';
  createTableOfType(type);
}

function createTableOfType(type) {
  const folderId = (state.activeFolderId && state.activeFolderId !== '__all__') ? state.activeFolderId : null;
  const tb = makeTable('Untitled table', 'Untitled table', folderId, type);
  state.tables.unshift(tb);
  state.activeId = tb.id;
  state.view = (type === 'items') ? 'disbursement' : 'tables';
  saveState();
  renderAll();
  setTimeout(() => {
    const h = document.getElementById('headline');
    if (h) { h.focus(); h.select(); }
  }, 40);
}

function openTable(id) {
  const tb = state.tables.find(t => t.id === id);
  state.activeId = id;
  state.view = (tb && tb.tableType === 'items') ? 'disbursement' : 'tables';
  state.searchQuery = '';
  const si = document.getElementById('searchInput');
  if (si) si.value = '';
  saveState();
  renderAll();
}

/* =====================================================================
   IMPORT / EXPORT
   ===================================================================== */
function buildAOA(tb) {
  const aoa = [];
  aoa.push([tb.tableDate || '', tb.headline]);
  aoa.push(tb.columns.slice());
  tb.rows.forEach(r => aoa.push(r.slice()));
  return aoa;
}

function tableFromAOA(aoa, fallbackName) {
  const isBlank = r => !r.some(v => String(v == null ? '' : v).trim() !== '');
  let first = 0, last = aoa.length - 1;
  while (first <= last && isBlank(aoa[first])) first++;
  while (last >= first && isBlank(aoa[last])) last--;
  const rows = aoa.slice(first, last + 1);
  if (rows.length === 0) return null;

  let tableDate = '';
  let headline = fallbackName || 'Imported table';
  let headerIdx = 0;
  // if first row has 2 cells and second has 7, first row is date+headline
  if (rows.length > 1 && rows[0].length >= 2 && rows[1].length >= 5) {
    tableDate = String(rows[0][0] == null ? '' : rows[0][0]).trim();
    const h = String(rows[0][1] == null ? '' : rows[0][1]).trim();
    if (h) headline = h;
    headerIdx = 1;
  } else {
    const firstNonEmpty = rows[0].map(v => String(v == null ? '' : v).trim()).filter(v => v !== '').length;
    let nextIdx = 1;
    while (nextIdx < rows.length && isBlank(rows[nextIdx])) nextIdx++;
    const secondNonEmpty = nextIdx < rows.length
      ? rows[nextIdx].map(v => String(v == null ? '' : v).trim()).filter(v => v !== '').length
      : 0;
    if (firstNonEmpty === 1 && secondNonEmpty > 1) {
      const found = rows[0].map(v => String(v == null ? '' : v).trim()).find(v => v !== '');
      headline = found || headline;
      headerIdx = nextIdx;
    }
  }

  let columns = rows[headerIdx].map((v, i) => String(v == null ? '' : v).trim() || ('Slot ' + (i + 1)));
  if (columns.length === 0) columns = ['Slot 1', 'Slot 2', 'Slot 3', 'Slot 4', 'Slot 5'];

  const data = rows.slice(headerIdx + 1).map(r => {
    const out = [];
    for (let i = 0; i < columns.length; i++) out.push(r[i] != null ? String(r[i]) : '');
    return out;
  });

  const folderId = (state.activeFolderId && state.activeFolderId !== '__all__') ? state.activeFolderId : null;
  const tb = makeTable(fallbackName || headline, headline, folderId, 'orders');
  tb.columns = columns;
  tb.tableDate = tableDate;
  tb.rowChecked = data.map(() => false);
  tb.rowCheckedDate = data.map(() => null);
  tb.rows = data.length ? data : [Array(columns.length).fill('')];
  return tb;
}

function exportExcel() {
  if (!window.XLSX) { toast(t('excelNotLoadedExport'), 'error'); return; }
  const tb = activeTable();
  if (!tb) return;
  const ws = XLSX.utils.aoa_to_sheet(buildAOA(tb));
  ws['!cols'] = tb.columns.map(() => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(tb.name));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  download(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    sanitizeFile(tb.name) + '.xlsx');
  toast(t('exportedXlsx'), 'success');
}

function exportCSV() {
  const tb = activeTable();
  if (!tb) return;
  const lines = [];
  lines.push([tb.tableDate, tb.headline]);
  lines.push(tb.columns);
  tb.rows.forEach(r => lines.push(r.slice()));
  const csv = lines.map(r => r.map(csvCell).join(',')).join('\r\n');
  download(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }),
    sanitizeFile(tb.name) + '.csv');
  toast(t('exportedCsv'), 'success');
}

function csvCell(v) {
  v = v == null ? '' : String(v);
  return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQ = false;
      } else field += c;
    } else {
      if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else if (c === '\r') { /* skip */ }
      else field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function exportJSON() {
  download(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
    'TableStudio-backup.json');
  toast(t('backupExported'), 'success');
}

function importFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const baseName = file.name.replace(/\.[^.]+$/, '');

  if (ext === 'csv' || ext === 'txt') {
    const reader = new FileReader();
    reader.onload = () => {
      const tb = tableFromAOA(parseCSV(String(reader.result)), baseName);
      finishImport(tb, baseName);
    };
    reader.readAsText(file);
    return;
  }

  if (ext === 'json') {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !Array.isArray(data.tables)) throw new Error('bad format');
        data.folders = data.folders || [];
        data.tables.forEach(migrateTable);
        data.theme = data.theme || 'light';
        data.lang = data.lang || 'en';
        data.statsOpen = data.statsOpen !== false;
        data.view = data.view || 'tables';
        data.searchQuery = data.searchQuery || '';
        data.activeFolderId = data.activeFolderId || null;
        data.searchMode = data.searchMode || 'all';
        data.statsDateFrom = data.statsDateFrom || '';
        data.statsDateTo = data.statsDateTo || '';
        data.monthlyDateFrom = data.monthlyDateFrom || '';
        data.monthlyDateTo = data.monthlyDateTo || '';
        if (!Array.isArray(data.donuts)) data.donuts = [{ id: uid(), kind: 'table' }, { id: uid(), kind: 'folder' }, { id: uid(), kind: 'all' }];
        state = data;
        state.activeId = state.tables[0] ? state.tables[0].id : null;
        saveState();
        renderAll();
        toast(t('backupImported'), 'success');
      } catch (e) { console.error(e); toast(t('couldNotImport'), 'error'); }
    };
    reader.readAsText(file);
    return;
  }

  if (!window.XLSX) { toast(t('excelNotLoaded'), 'error'); return; }
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const wb = XLSX.read(reader.result, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      const tb = tableFromAOA(aoa, baseName);
      finishImport(tb, baseName);
    } catch (e) { console.error(e); toast(t('couldNotImport'), 'error'); }
  };
  reader.readAsArrayBuffer(file);
}

function finishImport(tb, baseName) {
  if (!tb) { toast(t('nothingToImport'), 'error'); return; }
  state.tables.unshift(tb);
  state.activeId = tb.id;
  state.view = 'tables';
  saveState();
  renderAll();
  toast(t('imported').replace('{name}', tb.name || baseName), 'success');
}

/* =====================================================================
   PRINTING
   ===================================================================== */
function buildPrint(tb) {
  const el = document.getElementById('printSheet');
  const checked = (tb.rowChecked || []).filter(Boolean).length;
  const total = (tb.rowChecked || []).length;
  el.innerHTML =
    '<h1>' + escapeHtml(tb.headline || tb.name) + '</h1>' +
    '<div class="p-meta">' + escapeHtml(tb.name) + (tb.tableDate ? ' &middot; ' + escapeHtml(tb.tableDate) : '') + ' &middot; ' + tb.rows.length + ' ' + t('rows') + ' &times; ' +
      tb.columns.length + ' ' + t('slots') + ' &middot; ' + checked + '/' + total + ' ' + t('checked') +
      ' &middot; ' + t('printed') + ' ' + new Date().toLocaleString() + '</div>' +
    '<table class="p-table"><thead><tr><th>&#10003;</th>' +
      tb.columns.map(c => '<th>' + escapeHtml(c) + '</th>').join('') +
      '</tr></thead><tbody>' +
      tb.rows.map((r, i) => '<tr><td>' + ((tb.rowChecked[i]) ? '&#10003;' + (tb.rowCheckedDate[i] ? ' ' + escapeHtml(tb.rowCheckedDate[i]) : '') : '') + '</td>' +
        tb.columns.map((_, c) => '<td>' + escapeHtml(r[c] == null ? '' : r[c]) + '</td>').join('') + '</tr>').join('') +
      '</tbody></table>';
}

function printTable() {
  const tb = activeTable();
  if (!tb) { toast(t('noTable'), 'error'); return; }
  buildPrint(tb);
  window.print();
}

function buildPrintStats() {
  const el = document.getElementById('printSheet');
  const df = state.statsDateFrom || '';
  const dt = state.statsDateTo || '';
  function inRange(tb) {
    const ts = tb.tableDate ? new Date(tb.tableDate + 'T00:00:00').getTime() : tb.updatedAt;
    if (df) { const from = new Date(df + 'T00:00:00').getTime(); if (ts < from) return false; }
    if (dt) { const to = new Date(dt + 'T23:59:59').getTime(); if (ts > to) return false; }
    return true;
  }
  const included = state.tables.filter(inRange).filter(tb => (tb.tableType || 'orders') !== 'items');
  const groups = {};
  let totalRows = 0, totalChecked = 0, totalUnchecked = 0;
  included.forEach(tb => {
    tb.rows.forEach((row, i) => {
      const val = (row[0] || '').trim();
      if (val === '') return;
      totalRows++;
      const isChecked = !!tb.rowChecked[i];
      if (isChecked) totalChecked++; else totalUnchecked++;
      if (!groups[val]) groups[val] = { checked: 0, unchecked: 0 };
      if (isChecked) groups[val].checked++; else groups[val].unchecked++;
    });
  });
  const groupRows = Object.keys(groups).map(v => {
    const g = groups[v];
    return '<tr><td>' + escapeHtml(v) + '</td><td class="num">' + g.checked + '</td><td class="num">' + g.unchecked + '</td><td class="num">' + (g.checked + g.unchecked) + '</td></tr>';
  }).join('');
  const tableRows = included.map(tb => {
    const c = (tb.rowChecked || []).filter(Boolean).length;
    const tot = (tb.rowChecked || []).length;
    const folder = tb.folderId ? folderById(tb.folderId) : null;
    return '<tr><td>' + escapeHtml(tb.name) + '</td><td>' + escapeHtml(folder ? folder.name : t('uncategorized')) + '</td><td class="num">' + c + '</td><td class="num">' + (tot - c) + '</td><td class="num">' + tot + '</td></tr>';
  }).join('');

  el.innerHTML =
    '<h1>' + t('statsPageTitle') + '</h1>' +
    '<div class="p-meta">' + (df || dt ? (t('dateFrom') + ': ' + (df || '\u2014') + '  ' + t('dateTo') + ': ' + (dt || '\u2014')) : '') + ' &middot; ' + t('printed') + ' ' + new Date().toLocaleString() + '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin:16px 0;flex-wrap:wrap;">' +
      '<div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px;min-width:110px;"><div style="font-size:22px;font-weight:800;color:#6c5ce7;">' + totalRows + '</div><div style="font-size:11px;color:#555;">' + t('totalOrder') + '</div></div>' +
      '<div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px;min-width:110px;"><div style="font-size:22px;font-weight:800;color:#00b894;">' + totalChecked + '</div><div style="font-size:11px;color:#555;">' + t('completed') + '</div></div>' +
      '<div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px;min-width:110px;"><div style="font-size:22px;font-weight:800;color:#e74c3c;">' + totalUnchecked + '</div><div style="font-size:11px;color:#555;">' + t('unfinished') + '</div></div>' +
    '</div>' +
    '<div style="text-align:center;margin:20px 0;">' +
      '<svg width="180" height="180" viewBox="0 0 180 180">' +
        '<circle cx="90" cy="90" r="70" fill="none" stroke="#dfe1ee" stroke-width="20" />' +
        '<circle cx="90" cy="90" r="70" fill="none" stroke="#00b894" stroke-width="20" ' +
          'stroke-dasharray="' + (totalRows > 0 ? (totalChecked / totalRows * (2*Math.PI*70)).toFixed(2) : '0') + ' ' + (2*Math.PI*70).toFixed(2) + '" stroke-linecap="round" transform="rotate(-90 90 90)" />' +
        '<text x="90" y="90" text-anchor="middle" dominant-baseline="central" font-size="32" font-weight="800" fill="#23263a">' + (totalRows > 0 ? Math.round(totalChecked / totalRows * 100) : 0) + '%</text>' +
      '</svg>' +
      '<div style="font-size:14px;color:#555;margin-top:10px;">' + totalChecked + ' ' + t('completed') + ' / ' + totalUnchecked + ' ' + t('unfinished') + ' &middot; ' + totalRows + ' ' + t('totalOrder') + '</div>' +
    '</div>';
}

function printStatsPage() {
  buildPrintStats();
  window.print();
}

/* =====================================================================
   MONTHLY PRINT
   ===================================================================== */
function buildPrintMonthly() {
  const el = document.getElementById('printSheet');
  const df = state.monthlyDateFrom || '';
  const dt = state.monthlyDateTo || '';
  function inRange(tb) {
    if (df && tb.tableDate) { if (tb.tableDate < df) return false; }
    if (dt && tb.tableDate) { if (tb.tableDate > dt) return false; }
    return true;
  }
  const included = state.tables.filter(inRange).filter(tb => (tb.tableType || 'orders') !== 'items');
  const MONTHLY_TYPES = ['تكييف','كهرباء','سباكة','حداده','نجارة','نظافة','مدني','زراعة','دهان','سلامة','اخرى'];
  const completedCounts = [MONTHLY_TYPES.map(()=>0),MONTHLY_TYPES.map(()=>0),MONTHLY_TYPES.map(()=>0),MONTHLY_TYPES.map(()=>0)];
  const unfinishedCounts = [MONTHLY_TYPES.map(()=>0),MONTHLY_TYPES.map(()=>0),MONTHLY_TYPES.map(()=>0),MONTHLY_TYPES.map(()=>0)];
  const completedWeekTotal = [0,0,0,0];
  const unfinishedWeekTotal = [0,0,0,0];
  let completedTotal = 0, unfinishedTotal = 0;
  function weekOf(dateStr) {
    const m = String(dateStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return 0;
    const day = +m[3];
    if (day <= 7) return 0;
    if (day <= 14) return 1;
    if (day <= 21) return 2;
    return 3;
  }
  included.forEach(tb => {
    tb.rows.forEach((row, i) => {
      const type = (row[1] || '').trim();
      const idx = MONTHLY_TYPES.indexOf(type);
      const dateStr = tb.rowChecked[i]
        ? (row[4] || tb.rowCheckedDate[i] || row[3] || tb.tableDate || '')
        : (row[3] || tb.tableDate || '');
      const w = weekOf(dateStr);
      const isChecked = !!tb.rowChecked[i];
      if (isChecked) {
        completedTotal++; completedWeekTotal[w]++;
        if (idx >= 0) completedCounts[w][idx]++;
      } else {
        unfinishedTotal++; unfinishedWeekTotal[w]++;
        if (idx >= 0) unfinishedCounts[w][idx]++;
      }
    });
  });

  const WEEK_LABELS = ['الأسبوع 1', 'الأسبوع 2', 'الأسبوع 3', 'الأسبوع 4'];

  function buildTableHtml(title, weekCounts, weekTotals, grandTotal, color) {
    let rows = '';
    for (let w = 0; w < 4; w++) {
      const cells = MONTHLY_TYPES.map((_, i) => '<td class="num">' + weekCounts[w][i] + '</td>').join('');
      rows += '<tr><td>' + WEEK_LABELS[w] + '</td>' + cells + '<td class="num">' + weekTotals[w] + '</td></tr>';
    }
    const totalCells = MONTHLY_TYPES.map((_, i) => {
      const tot = weekCounts.reduce((s, w) => s + w[i], 0);
      return '<td class="num">' + tot + '</td>';
    }).join('');
    rows += '<tr style="font-weight:bold;"><td>المجموع</td>' + totalCells + '<td class="num" style="color:' + color + ';">' + grandTotal + '</td></tr>';
    return '<h2>' + escapeHtml(title) + '</h2>' +
      '<table class="p-table"><thead><tr><th></th>' + MONTHLY_TYPES.map(ty => '<th>' + escapeHtml(ty) + '</th>').join('') + '<th class="num">' + t('total') + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  el.innerHTML =
    '<h1>' + (t('monthlyTables') || 'Monthly tables') + '</h1>' +
    '<div class="p-meta">' + (df || dt ? (t('dateFrom') + ': ' + (df || '\\u2014') + '  ' + t('dateTo') + ': ' + (dt || '\\u2014')) : '') + ' &middot; ' + t('printed') + ' ' + new Date().toLocaleString() + '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin:16px 0;flex-wrap:wrap;">' +
      '<div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px;min-width:110px;"><div style="font-size:22px;font-weight:800;color:#6c5ce7;">' + (completedTotal + unfinishedTotal) + '</div><div style="font-size:11px;color:#555;">' + t('total') + '</div></div>' +
      '<div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px;min-width:110px;"><div style="font-size:22px;font-weight:800;color:#00b894;">' + completedTotal + '</div><div style="font-size:11px;color:#555;">' + t('completed') + '</div></div>' +
      '<div style="text-align:center;padding:10px 18px;border:1px solid #ccc;border-radius:8px;min-width:110px;"><div style="font-size:22px;font-weight:800;color:#e74c3c;">' + unfinishedTotal + '</div><div style="font-size:11px;color:#555;">' + t('unfinished') + '</div></div>' +
    '</div>' +
    buildTableHtml(t('completed') + ' ' + t('rows'), completedCounts, completedWeekTotal, completedTotal, 'var(--checked)') +
    buildTableHtml(t('unfinished') + ' ' + t('rows'), unfinishedCounts, unfinishedWeekTotal, unfinishedTotal, 'var(--danger)');
}

function printMonthlyPage() {
  buildPrintMonthly();
  window.print();
}

/* =====================================================================
   SEARCH
   ===================================================================== */
function runSearch() {
  state.searchQuery = (document.getElementById('searchInput').value || '').trim();
  state.dateFrom = document.getElementById('dateFrom').value || '';
  state.dateTo = document.getElementById('dateTo').value || '';
  state.numFilter = (document.getElementById('numFilter').value || '').trim();
  state.searchMode = document.getElementById('searchMode').value || 'all';
  renderAll();
}

function clearSearch() {
  state.searchQuery = '';
  state.dateFrom = '';
  state.dateTo = '';
  state.numFilter = '';
  const si = document.getElementById('searchInput');
  if (si) si.value = '';
  const df = document.getElementById('dateFrom');
  if (df) df.value = '';
  const dt = document.getElementById('dateTo');
  if (dt) dt.value = '';
  const nf = document.getElementById('numFilter');
  if (nf) nf.value = '';
  const sm = document.getElementById('searchMode');
  if (sm) sm.value = 'all';
  state.searchMode = 'all';
  renderAll();
}

function inDateRange(ts) {
  if (state.dateFrom) {
    const from = new Date(state.dateFrom + 'T00:00:00').getTime();
    if (ts < from) return false;
  }
  if (state.dateTo) {
    const to = new Date(state.dateTo + 'T23:59:59').getTime();
    if (ts > to) return false;
  }
  return true;
}

function searchMatches(text, q) {
  if (!q) return true;
  return String(text == null ? '' : text).toLowerCase().includes(q.toLowerCase());
}

function performSearch() {
  const q = state.searchQuery;
  const hasFilter = q || state.dateFrom || state.dateTo || state.numFilter;
  if (!hasFilter) return null;

  const mode = state.searchMode;
  const foldersRes = [];
  const filesRes = [];
  const slotsRes = [];
  const rowsRes = [];

  state.folders.forEach(f => {
    if (!inDateRange(f.updatedAt)) return;
    let match = false;
    if (mode === 'folders' || mode === 'names' || mode === 'all') {
      if (searchMatches(f.name, q)) match = true;
    }
    if (mode === 'dates' || mode === 'all') {
      if (searchMatches(fmtDate(f.createdAt), q) || searchMatches(fmtDate(f.updatedAt), q)) match = true;
    }
    if (!q) match = true;
    if (match) {
      foldersRes.push({ id: f.id, name: f.name, meta: t('metaEdited') + ' ' + fmtDateShort(f.updatedAt), count: state.tables.filter(tb => tb.folderId === f.id).length });
    }
  });

  state.tables.forEach(tb => {
    if (!inDateRange(tb.updatedAt)) return;
    const folder = tb.folderId ? folderById(tb.folderId) : null;
    const folderName = folder ? folder.name : t('uncategorized');

    let numOk = true;
    if (state.numFilter) {
      const n = state.numFilter;
      numOk = String(tb.rows.length).includes(n) || String(tb.columns.length).includes(n) ||
        tb.rows.some(r => r.some(c => String(c).includes(n)));
    }
    if (!numOk) return;

    let match = false;
    if (mode === 'names' || mode === 'all') {
      if (searchMatches(tb.name, q) || searchMatches(tb.headline, q) || searchMatches(folderName, q) || tb.columns.some(c => searchMatches(c, q))) match = true;
    }
    if (mode === 'folders' || mode === 'all') {
      if (searchMatches(folderName, q)) match = true;
    }
    if (mode === 'numbers' || mode === 'all') {
      if (searchMatches(String(tb.rows.length), q) || searchMatches(String(tb.columns.length), q) ||
          tb.rows.some(r => r.some(c => searchMatches(c, q)))) match = true;
    }
    if (mode === 'dates' || mode === 'all') {
      if (searchMatches(fmtDate(tb.createdAt), q) || searchMatches(fmtDate(tb.updatedAt), q) || searchMatches(tb.tableDate, q)) match = true;
    }
    if (!q) match = true;
    if (match) {
      filesRes.push({ id: tb.id, name: tb.name, headline: tb.headline, folderName,
        meta: tb.rows.length + ' ' + t('metaRows') + ' \u00b7 ' + tb.columns.length + ' ' + t('metaSlots') + ' \u00b7 ' + fmtDateShort(tb.updatedAt) });
    }
  });

  state.tables.forEach(tb => {
    if (!inDateRange(tb.updatedAt)) return;
    const folder = tb.folderId ? folderById(tb.folderId) : null;
    const folderName = folder ? folder.name : t('uncategorized');
    tb.columns.forEach((col, c) => {
      let numOk = true;
      if (state.numFilter) {
        const n = state.numFilter;
        const cellVals = tb.rows.map(r => r[c]);
        numOk = cellVals.some(v => String(v).includes(n));
      }
      if (!numOk) return;

      const cellVals = tb.rows.map(r => r[c]).filter(v => String(v).trim() !== '');
      let match = false;
      if (mode === 'names' || mode === 'all') {
        if (searchMatches(col, q) || searchMatches(tb.name, q)) match = true;
      }
      if (mode === 'numbers' || mode === 'all') {
        if (cellVals.some(v => searchMatches(v, q))) match = true;
      }
      if (mode === 'dates' || mode === 'all') {
        if (searchMatches(fmtDate(tb.updatedAt), q) || searchMatches(tb.tableDate, q)) match = true;
      }
      if (mode === 'folders' || mode === 'all') {
        if (searchMatches(folderName, q)) match = true;
      }
      if (!q) match = true;
      if (match) {
        slotsRes.push({ tableId: tb.id, tableName: tb.name, folderName, slotName: col, slotIndex: c,
          meta: (tb.rowChecked.filter(Boolean).length + '/' + tb.rowChecked.length + ' ' + t('metaChecked')) + ' \u00b7 ' + cellVals.length + ' filled \u00b7 ' + folderName });
      }
    });
  });

  // Rows
  state.tables.forEach(tb => {
    if (!inDateRange(tb.updatedAt)) return;
    const folder = tb.folderId ? folderById(tb.folderId) : null;
    const folderName = folder ? folder.name : t('uncategorized');
    tb.rows.forEach((row, r) => {
      // number filter
      let numOk = true;
      if (state.numFilter) {
        const n = state.numFilter;
        numOk = row.some(c => String(c).includes(n));
      }
      if (!numOk) return;
      let match = false;
      if (mode === 'names' || mode === 'all') {
        if (tb.columns.some((col, c) => searchMatches(col, q) || searchMatches(row[c], q))) match = true;
        if (searchMatches(tb.name, q) || searchMatches(tb.headline, q)) match = true;
      }
      if (mode === 'numbers' || mode === 'all') {
        if (row.some(c => searchMatches(c, q))) match = true;
      }
      if (mode === 'dates' || mode === 'all') {
        if (searchMatches(fmtDate(tb.updatedAt), q) || searchMatches(tb.tableDate, q) || searchMatches(tb.rowCheckedDate[r], q)) match = true;
      }
      if (mode === 'folders' || mode === 'all') {
        if (searchMatches(folderName, q)) match = true;
      }
      if (!q) match = true;
      if (match && row.some(c => String(c).trim() !== '')) {
        rowsRes.push({ tableId: tb.id, tableName: tb.name, folderName, rowIndex: r,
          slot1: row[0] || '', slot5: row[4] || '', checked: !!tb.rowChecked[r],
          meta: (tb.rowChecked[r] ? t('checked') : t('unchecked')) + ' \u00b7 ' + folderName });
      }
    });
  });

  return { folders: foldersRes.slice(0, 50), files: filesRes.slice(0, 50), slots: slotsRes.slice(0, 50), rows: rowsRes.slice(0, 50) };
}

function renderSearchResults() {
  const nv = document.getElementById('normalView');
  const sv = document.getElementById('searchView');
  const sp = document.getElementById('statsPageView');
  const mp = document.getElementById('monthlyPageView');
  if (nv) nv.hidden = true;
  if (sp) sp.hidden = true;
  if (mp) mp.hidden = true;
  const res = performSearch();
  if (!res) { renderWorkspace(); return; }
  const total = res.folders.length + res.files.length + res.slots.length + res.rows.length;

  let html = '<div class="search-results">';
  if (total === 0) {
    html += '<div class="sr-empty">' + t('noMatches') + '</div>';
  } else {
    if (res.folders.length) {
      html += '<div class="sr-section"><h4>&#128193; ' + t('searchFolders') + ' (' + res.folders.length + ')</h4>';
      res.folders.forEach(f => {
        html += '<div class="sr-item" data-kind="folder" data-id="' + escapeHtml(f.id) + '">' +
          '<span class="sr-icon">&#128193;</span>' +
          '<div class="sr-main"><div class="sr-name">' + escapeHtml(f.name) + '</div>' +
          '<div class="sr-sub">' + escapeHtml(f.meta) + ' \u00b7 ' + f.count + ' files</div></div>' +
          '<span class="sr-badge">' + t('folderBadge') + '</span></div>';
      });
      html += '</div>';
    }
    if (res.rows.length) {
      html += '<div class="sr-section"><h4>&#128203; Rows (' + res.rows.length + ')</h4>';
      res.rows.forEach(s => {
        const primary = s.slot1 && s.slot1.trim() ? s.slot1 : ('Row ' + (s.rowIndex + 1));
        html += '<div class="sr-item" data-kind="row" data-table="' + escapeHtml(s.tableId) + '" data-row="' + s.rowIndex + '">' +
          '<span class="sr-icon">&#128203;</span>' +
          '<div class="sr-main"><div class="sr-name">' + escapeHtml(primary) + '</div>' +
          '<div class="sr-sub">' + escapeHtml(activeTable() ? activeTable().columns[0] : 'Slot 1') + ': ' + escapeHtml(s.slot1 || '\u2014') + ' \u00b7 ' + escapeHtml(makeSlots()[4]) + ': ' + escapeHtml(s.slot5 || '\u2014') + ' \u00b7 ' + escapeHtml(s.tableName) + '</div></div>' +
          '<span class="sr-badge">' + (s.checked ? t('checked') : t('unchecked')) + '</span></div>';
      });
      html += '</div>';
    }
    if (res.slots.length) {
      html += '<div class="sr-section"><h4>&#128204; ' + t('searchSlots') + ' (' + res.slots.length + ')</h4>';
      res.slots.forEach(s => {
        html += '<div class="sr-item" data-kind="slot" data-table="' + escapeHtml(s.tableId) + '" data-col="' + s.slotIndex + '">' +
          '<span class="sr-icon">&#128204;</span>' +
          '<div class="sr-main"><div class="sr-name">' + escapeHtml(s.slotName) + '</div>' +
          '<div class="sr-sub">' + escapeHtml(s.tableName) + ' \u00b7 ' + escapeHtml(s.meta) + '</div></div>' +
          '<span class="sr-badge">' + t('slotBadge') + '</span></div>';
      });
      html += '</div>';
    }
  }
  html += '</div>';
  if (sv) { sv.hidden = false; sv.innerHTML = html; }

  const container = sv || document;
  container.querySelectorAll('.sr-item').forEach(el => {
    el.addEventListener('click', () => {
      const kind = el.dataset.kind;
      if (kind === 'folder') {
        state.activeFolderId = el.dataset.id;
        state.searchQuery = '';
        const si = document.getElementById('searchInput'); if (si) si.value = '';
        renderAll();
      } else if (kind === 'file') {
        openTable(el.dataset.id);
      } else if (kind === 'slot') {
        openTable(el.dataset.table);
        setTimeout(() => {
          const c = +el.dataset.col;
          const cell = document.querySelector('#gridWrap input.cell-input[data-r="0"][data-c="' + c + '"]');
          if (cell) { cell.focus(); cell.select(); }
        }, 60);
      } else if (kind === 'row') {
        openTable(el.dataset.table);
        setTimeout(() => {
          const r = +el.dataset.row;
          const cell = document.querySelector('#gridWrap input.cell-input[data-r="' + r + '"][data-c="0"]');
          if (cell) { cell.focus(); cell.select(); }
          const tr = document.querySelectorAll('#gridWrap tbody tr')[r];
          if (tr) { tr.scrollIntoView({ block: 'center' }); tr.classList.add('search-highlight'); }
        }, 100);
      }
    });
  });
}

/* =====================================================================
   WIRING
   ===================================================================== */
function bindEvents() {
  const _set = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  _set('btnNew', newTable);
  _set('btnNew2', newTable);
  _set('btnNewFolder', newFolder);
  _set('btnNewFolder2', newFolder);
  _set('btnPrint', printTable);
  document.getElementById('btnStats').onclick = () => {
    state.view = 'stats';
    renderAll();
  };
  document.getElementById('btnTables').onclick = () => {
    state.view = 'tables';
    renderAll();
  };
  const btnDisbursement = document.getElementById('btnDisbursement');
  if (btnDisbursement) btnDisbursement.onclick = () => {
    state.view = 'disbursement';
    renderAll();
  };
  const btnMonthly = document.getElementById('btnMonthly');
  if (btnMonthly) btnMonthly.onclick = () => {
    state.view = 'monthly';
    renderAll();
  };
  document.getElementById('btnTheme').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyTheme();
  };
  const langBtn = document.getElementById('btnLang');
  if (langBtn) {
    langBtn.onclick = () => {
      state.lang = (state.lang === 'ar') ? 'en' : 'ar';
      saveState();
      renderAll();
    };
  }
  const btnImport = document.getElementById('btnImport');
  if (btnImport) btnImport.onclick = () => {
    const fi = document.getElementById('fileInput');
    if (fi) { fi.value = ''; fi.click(); }
  };
  const fileInput = document.getElementById('fileInput');
  if (fileInput) fileInput.addEventListener('change', e => {
    if (e.target.files && e.target.files[0]) importFile(e.target.files[0]);
    e.target.value = '';
  });

  const dd = document.querySelector('.dropdown');
  const exportBtn = document.getElementById('btnExport');
  if (dd && exportBtn) {
    exportBtn.onclick = e => { e.stopPropagation(); dd.classList.toggle('open'); };
    document.addEventListener('click', () => dd.classList.remove('open'));
    const em = document.getElementById('exportMenu');
    if (em) em.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      dd.classList.remove('open');
      if (b.dataset.fmt === 'xlsx') exportExcel();
      else if (b.dataset.fmt === 'csv') exportCSV();
      else if (b.dataset.fmt === 'json') exportJSON();
    });
  }

  document.getElementById('headline').addEventListener('input', e => {
    const tb = activeTable();
    if (!tb) return;
    tb.headline = e.target.value;
    tb.updatedAt = Date.now();
    scheduleSave();
  });

  document.getElementById('folderSelect').addEventListener('change', e => {
    const tb = activeTable();
    if (!tb) return;
    tb.folderId = e.target.value || null;
    tb.updatedAt = Date.now();
    saveState();
    renderFolders();
    renderSidebar();
  });

  // Table date
  const tdInput = document.getElementById('tableDate');
  if (tdInput) {
    tdInput.addEventListener('change', e => {
      const tb = activeTable();
      if (!tb) return;
      tb.tableDate = e.target.value;
      tb.updatedAt = Date.now();
      scheduleSave();
    });
  }

  // Disbursement search
  const disbInput = document.getElementById('disbSearchInput');
  if (disbInput) {
    disbInput.value = state.disbSearch || '';
    disbInput.addEventListener('input', () => {
      state.disbSearch = disbInput.value.trim();
      const tb = activeTable();
      if (tb) renderGrid(tb);
    });
  }

  // Search
  const si = document.getElementById('searchInput');
  let searchTimer = null;
  si.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runSearch, 180);
  });
  si.addEventListener('keydown', e => {
    if (e.key === 'Escape') { clearSearch(); si.blur(); }
  });
  document.getElementById('searchMode').addEventListener('change', runSearch);

  document.getElementById('searchAdvToggle').onclick = () => {
    const af = document.getElementById('advFilters');
    af.hidden = !af.hidden;
  };
  ['dateFrom', 'dateTo', 'numFilter'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', runSearch);
    if (el && id === 'numFilter') el.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(runSearch, 250); });
  });
  document.getElementById('advClear').onclick = clearSearch;

  const menuBtn = document.getElementById('btnMenuMobile');
  const sidebar = document.querySelector('.sidebar');
  const backdrop = document.getElementById('sidebarBackdrop');
  if (menuBtn && sidebar && backdrop) {
    menuBtn.onclick = () => { sidebar.classList.add('open'); backdrop.classList.add('open'); };
    backdrop.onclick = () => { sidebar.classList.remove('open'); backdrop.classList.remove('open'); };
  }
  document.getElementById('modalOverlay').addEventListener('click', e => {
    if (e.target.id === 'modalOverlay') hideModal();
  });

  // hide row context menu on click/escape
  document.addEventListener('click', (e) => {
    const m = document.getElementById('rowContextMenu');
    if (m && !m.contains(e.target)) hideRowContextMenu();
  });
  document.addEventListener('contextmenu', (e) => {
    // hide menu if right-click elsewhere
    if (!e.target.closest('tr')) hideRowContextMenu();
  }, true);

  window.addEventListener('beforeprint', () => {
    if (state.view === 'stats') buildPrintStats();
    else if (state.view === 'monthly') buildPrintMonthly();
    else {
      const tb = activeTable();
      if (tb) buildPrint(tb);
    }
  });

  window.addEventListener('beforeunload', () => {
    saveState();
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveState();
      toast(t('saved'), 'success');
    }
  });
}

/* Translate static UI text */
function translateStaticUI() {
  const btnNew = document.getElementById('btnNew');
  if (btnNew) btnNew.innerHTML = '&#10010; ' + t('newTable');
  const btnNewFolder = document.getElementById('btnNewFolder');
  if (btnNewFolder) btnNewFolder.textContent = t('newFolder');
  const btnImport = document.getElementById('btnImport');
  if (btnImport) btnImport.innerHTML = '&#8686; ' + t('import');
  const btnExport = document.getElementById('btnExport');
  if (btnExport) btnExport.innerHTML = t('export') + ' &#9662;';
  const btnStats = document.getElementById('btnStats');
  if (btnStats) btnStats.innerHTML = '&#128202; ' + t('statistics');
  const btnTables = document.getElementById('btnTables');
  if (btnTables) btnTables.innerHTML = '&#128196; ' + t('tables');
  const btnDisbursement = document.getElementById('btnDisbursement');
  if (btnDisbursement) btnDisbursement.innerHTML = '&#128209; ' + (t('disbursement') || 'Record preview');
  const btnMonthly = document.getElementById('btnMonthly');
  if (btnMonthly) btnMonthly.innerHTML = '&#128197; ' + (t('monthlyTables') || 'Monthly reports');
  const btnPrint = document.getElementById('btnPrint');
  if (btnPrint) btnPrint.innerHTML = '&#128424; ' + t('print');
  const btnTheme = document.getElementById('btnTheme');
  if (btnTheme) btnTheme.title = t('themeToggle');

  const si = document.getElementById('searchInput');
  if (si) si.placeholder = t('searchPlaceholder');
  const sm = document.getElementById('searchMode');
  if (sm) {
    sm.options[0].text = t('searchAll');
    sm.options[1].text = t('searchNames');
    sm.options[2].text = t('searchNumbers');
    sm.options[3].text = t('searchDates');
    sm.options[4].text = t('searchFolders');
  }
  const advToggle = document.getElementById('searchAdvToggle');
  if (advToggle) advToggle.title = t('advToggle');
  const af = document.getElementById('advFilters');
  if (af) {
    const labels = af.querySelectorAll('label');
    if (labels[0]) labels[0].childNodes[0].textContent = t('dateFrom') + ' ';
    if (labels[1]) labels[1].childNodes[0].textContent = t('dateTo') + ' ';
    if (labels[2]) labels[2].childNodes[0].textContent = t('number') + ' ';
  }
  const advClear = document.getElementById('advClear');
  if (advClear) advClear.textContent = t('clearFilters');

  const em = document.getElementById('exportMenu');
  if (em) {
    const btns = em.querySelectorAll('button');
    if (btns[0]) btns[0].textContent = t('exportXlsx');
    if (btns[1]) btns[1].textContent = t('exportCsv');
    if (btns[2]) btns[2].textContent = t('exportJson');
  }

  const bnf2 = document.getElementById('btnNewFolder2');
  if (bnf2) bnf2.title = t('newFolder');
  const bn2 = document.getElementById('btnNew2');
  if (bn2) bn2.title = t('newTable');

  const mc = document.getElementById('modalClose');
  if (mc) mc.title = t('close');

  setStatus(t('allChangesSaved'));
}

bindEvents();
translateStaticUI();
renderAll();

const origRenderAll = renderAll;
renderAll = function() {
  origRenderAll();
  translateStaticUI();
};

// Cloud sync (Firebase) - phone is read-only viewer
function loadFromCloud() {
  if (!fbDb) return;
  try {
    fbDb.collection('app').doc('state').onSnapshot((snap) => {
      if (!snap.exists) return;
      const data = snap.data();
      const raw = data && data.json ? data.json : '';
      if (!raw) return;
      try {
        const s = JSON.parse(raw);
        if (s && Array.isArray(s.tables)) {
          state = s;
          currentLang = (state && state.lang) || 'en';
          if (Array.isArray(state.tables)) state.tables.forEach(migrateTable);
          renderAll();
        }
      } catch (e) { console.warn('cloud parse failed', e); }
    }, (err) => console.warn('cloud listen failed', err));
  } catch (e) { console.warn('cloud load failed', e); }
}
// disable local saving on phone (read-only)
saveState = function () { /* read-only: no local writes */ };
scheduleSave = function () { /* read-only */ };

setTimeout(loadFromCloud, 500);
