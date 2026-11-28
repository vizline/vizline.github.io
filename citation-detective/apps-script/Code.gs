const SHEET_NAME = 'Responses';
const HEADERS = ['timestamp','thesis','aiEngine','verificationTool','durationSeconds','citation1','verdict1','citation2','verdict2','citation3','verdict3','citation4','verdict4','citation5','verdict5'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getSheet_();
    const results = data.results || [];
    const row = [new Date(data.timestamp || Date.now()), data.thesis || '', data.aiEngine || '', data.verificationTool || '', Number(data.durationSeconds) || 0];
    for (let i = 0; i < 5; i++) row.push(results[i] ? results[i].citation : '', results[i] ? results[i].verdict : '');
    sheet.appendRow(row);
    return json_({ok:true});
  } catch (err) {
    return json_({ok:false,error:String(err)});
  } finally { lock.releaseLock(); }
}

function doGet(e) {
  const data = aggregate_();
  if (e && e.parameter && e.parameter.callback) {
    const callback = String(e.parameter.callback).replace(/[^a-zA-Z0-9_.$]/g, '');
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(data) + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(data);
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) { sheet.appendRow(HEADERS); sheet.setFrozenRows(1); }
  return sheet;
}

function aggregate_() {
  const sheet = getSheet_();
  const rows = sheet.getLastRow() < 2 ? [] : sheet.getRange(2,1,sheet.getLastRow()-1,HEADERS.length).getValues();
  const since = new Date();
  since.setMonth(since.getMonth() - 3);
  const overall = {confirmed:0,partial:0,hallucinated:0};
  const engines = {}; let duration = 0; let people = 0;
  rows.forEach(r => {
    const timestamp = r[0] instanceof Date ? r[0] : new Date(r[0]);
    if (timestamp < since) return;
    people++; duration += Number(r[4]) || 0;
    const name = r[2] || 'Not specified';
    if (!engines[name]) engines[name] = {engine:name,people:0,confirmed:0,partial:0,hallucinated:0};
    engines[name].people++;
    [6,8,10,12,14].forEach(i => { const v=r[i]; if (overall[v] !== undefined) { overall[v]++; engines[name][v]++; } });
  });
  return {people:people,averageSeconds:people?duration/people:0,totalCitations:overall.confirmed+overall.partial+overall.hallucinated,overall:overall,byEngine:Object.keys(engines).map(k=>engines[k]).sort((a,b)=>b.people-a.people)};
}

function json_(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
