'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const SCOPES = ['all', 'index.html', 'ancient.html', 'direct.html', 'etc.html'];
const LEVELS = ['info', 'important', 'warning'];
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function readAlerts(publicDir) {
  const file = path.join(publicDir, 'alerts.json');
  if (!fs.existsSync(file)) return [];
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!Array.isArray(data.alerts)) throw new Error('Invalid alerts file');
  return data.alerts;
}
function writeAlerts(publicDir, alerts) {
  const file = path.join(publicDir, 'alerts.json');
  const temporary = file + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  try { fs.writeFileSync(temporary, JSON.stringify({version: 1, alerts}, null, 2) + '\n'); fs.renameSync(temporary, file); }
  finally { if (fs.existsSync(temporary)) fs.unlinkSync(temporary); }
}
function renderAlertsAdmin(publicDir) {
  const alerts = readAlerts(publicDir);
  return `<div class="form-container" id="alerts-admin"><h2>Alerts &amp; announcements</h2>
    <p class="note">Messages appear in the site's Alerts inbox. Optional popups appear once per browser. Message text is displayed as plain text.</p>
    <form method="POST" action="/alerts">
      <label>Alert title<input name="title" type="text" maxlength="120" required></label>
      <label>Message<textarea name="message" rows="5" maxlength="8000" required></textarea></label>
      <label>Message type<select name="level"><option value="info">Information</option><option value="important">Important</option><option value="warning">Warning</option></select></label>
      <label>Show on<select name="scope">${SCOPES.map(s=>`<option value="${s}">${s==='all'?'All reading pages':s}</option>`).join('')}</select></label>
      <label><input name="popup" type="checkbox"> Also show as a popup</label>
      <label>Expiry date (optional, end of day UTC)<input name="expires" type="date" style="display:block;padding:10px;border:1px solid #cfd8dc;border-radius:8px"></label>
      <label>Password<input name="password" type="password" required autocomplete="current-password"></label>
      <button type="submit">Publish alert</button>
    </form>
    <h3>Saved alerts (${alerts.length})</h3>
    ${alerts.length?alerts.slice().reverse().map(a=>`<details style="border-top:1px solid #dce3e9;padding:12px 0"><summary>${escapeHTML(a.title)} · ${escapeHTML(a.scope)} · ${a.hidden?'Hidden':'Published'}</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">${escapeHTML(a.message)}</p><p class="note">${escapeHTML(a.level)} · ${a.popup?'Popup + inbox':'Inbox'}${a.expiresAt?' · Expires '+escapeHTML(a.expiresAt):''}</p><form method="POST" action="/alerts/${encodeURIComponent(a.id)}/${a.hidden?'restore':'hide'}"><label>Password to ${a.hidden?'restore':'hide'}<input type="password" name="password" required autocomplete="current-password"></label><button type="submit">${a.hidden?'Restore alert':'Hide alert'}</button></form></details>`).join(''):'<p class="note">No alerts yet.</p>'}
    <p><a href="/index.html">Open reading site ↗</a></p></div>`;
}
function installAlerts(app, {publicDir, password, appendLog}) {
  const parser = express.urlencoded({extended: false, limit: '32kb'});
  const auth = (req,res,next) => {
    if (typeof req.body.password !== 'string' || req.body.password !== password) return res.status(401).send('Invalid password. <a href="/#alerts-admin">Back</a>');
    next();
  };
  app.get('/alerts.json', (req,res) => {res.set('Cache-Control','no-store');res.json({version:1,alerts:readAlerts(publicDir).filter(a=>a.hidden!==true)});});
  app.post('/alerts', parser, auth, (req,res) => {
    const {title,message,level,scope,expires} = req.body;
    if (typeof title!=='string'||!title.trim()||title.length>120||typeof message!=='string'||!message.trim()||message.length>8000||!LEVELS.includes(level)||!SCOPES.includes(scope)) return res.status(400).send('Invalid alert fields. <a href="/#alerts-admin">Back</a>');
    let expiresAt = null;
    if (expires) {
      if (typeof expires!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(expires)) return res.status(400).send('Invalid expiry date.');
      const date = new Date(expires+'T23:59:59.999Z');
      if (!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==expires||date.getTime()<=Date.now()) return res.status(400).send('Expiry must be a valid future date.');
      expiresAt=date.toISOString();
    }
    const alerts = readAlerts(publicDir);
    if(alerts.length>=200)return res.status(400).send('Saved alert limit reached (200).');
    const alert = {id:crypto.randomUUID(),title:title.trim(),message:message.trim(),level,scope,popup:req.body.popup==='on',createdAt:new Date().toISOString(),expiresAt};
    alerts.push(alert);writeAlerts(publicDir,alerts);
    appendLog({time:alert.createdAt,action:'publish-alert',alertId:alert.id});
    res.redirect(303,'/#alerts-admin');
  });
  app.post('/alerts/:id/:action', parser, auth, (req,res) => {
    if(!['hide','restore'].includes(req.params.action))return res.status(404).send('Action not found.');
    const alerts=readAlerts(publicDir),alert=alerts.find(a=>a.id===req.params.id);
    if(!alert)return res.status(404).send('Alert not found.');
    alert.hidden=req.params.action==='hide';
    writeAlerts(publicDir,alerts);appendLog({time:new Date().toISOString(),action:alert.hidden?'hide-alert':'restore-alert',alertId:alert.id});res.redirect(303,'/#alerts-admin');
  });
}
module.exports={installAlerts,renderAlertsAdmin,readAlerts};
