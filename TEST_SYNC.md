# 🔄 Testing Sync Functionality

## Current Status
✅ Backend running on http://localhost:8000
✅ Frontend running on http://localhost:3001
✅ CORS configured for port 3001
✅ Sync logging enabled

## How to Test Sync

### **Step 1: Open Browser Console**
1. Go to http://localhost:3001
2. Press `F12` or `Cmd+Option+I` to open DevTools
3. Click **Console** tab

### **Step 2: Submit a Form**
1. Fill in all form fields (Name, Email, Age, Phone)
2. Click **Submit Form**
3. Watch console for:
   ```
   📝 Submitting form: {status: "pending", ...}
   ```
4. You should see success message: "✅ Form submitted successfully!"

### **Step 3: Check Records Tab**
1. Click **Records** tab
2. You should see your submission in:
   - **Pending** column (if normal behavior)
   - **Flagged** column (if suspicious)

### **Step 4: Test Manual Sync**
1. Make sure you're **Online** (status bar shows green dot)
2. Click the **🔄 Sync Now** button
3. Watch console for detailed logs:
   ```
   🔄 Starting manual sync...
   🔄 syncToServer called, checking online status...
   ✅ Device is online, fetching pending records...
   📋 Found X pending record(s) to sync
   🚀 Sending X record(s) to http://localhost:8000/sync...
   📡 Server response status: 200 OK
   📦 Server response: {success: true, results: [...]}
   ✅ Record form-xxx synced successfully
   ✅ Sync complete: X synced, 0 conflicts, 0 errors
   ✅ Sync completed: {success: true, synced: X, ...}
   ```
4. You should see alert: "✅ Sync successful! X record(s) synced."
5. Check **Records** tab - records should move to **Synced** column

### **Step 5: Test Auto-Sync (Optional)**
1. Turn off WiFi/Network (go offline)
2. Submit a form - it will save locally
3. Turn WiFi back on
4. Watch console - auto-sync should trigger:
   ```
   Device came online, attempting sync...
   🔄 Auto-sync completed: {success: true, synced: X}
   ```
5. You should see alert: "✅ Auto-sync: X record(s) synced to server"

---

## 🔍 What to Look For

### **Sync IS Working If:**
✅ Console shows detailed sync logs
✅ "Sync Now" button triggers sync
✅ Alert shows "Sync successful!"
✅ Records move from Pending → Synced
✅ Backend receives POST to /sync endpoint
✅ No CORS errors in console

### **Sync NOT Working If:**
❌ No console logs when clicking "Sync Now"
❌ CORS error: "blocked by CORS policy"
❌ Network error in console
❌ Records stay in "Pending" after sync
❌ Alert shows "Sync failed"
❌ Backend not responding (check http://localhost:8000/health)

---

## 🐛 Troubleshooting

### **CORS Error**
```
Access to fetch at 'http://localhost:8000/sync' from origin 'http://localhost:3001' 
has been blocked by CORS policy
```
**Solution**: Backend has been updated to allow port 3001. Restart backend if needed.

### **Backend Not Running**
```
Failed to fetch
```
**Solution**: 
```bash
cd Users/macbook/Vibenity/backend
python3 -m uvicorn app:app --reload --host 0.0.0.0 --port 8000
```

### **No Pending Records**
```
📋 Found 0 pending record(s) to sync
```
**Solution**: Submit a form first, then try syncing.

### **Encryption Error**
```
Failed to decrypt record
```
**Solution**: This is a data integrity issue. Clear IndexedDB:
1. DevTools → Application → Storage → IndexedDB
2. Delete "VibeValid8DB"
3. Refresh page

---

## 📊 Backend Verification

### Check if backend is running:
```bash
curl http://localhost:8000/health
# Should return: {"status":"healthy"}
```

### Check backend logs:
```bash
tail -f /tmp/vibevalid8_backend.log
```

### Test sync endpoint directly:
```bash
curl -X POST http://localhost:8000/sync \
  -H "Content-Type: application/json" \
  -d '{"records":[]}'
# Should return: {"success":true,"results":[]}
```

---

## ✅ Expected Flow

1. **Submit Form** → Saved to IndexedDB with status "pending"
2. **Click Sync** → Sends encrypted data to backend
3. **Backend** → Stores in SQLite, returns success
4. **Frontend** → Updates record status to "synced"
5. **Records Tab** → Shows record in "Synced" column

---

## 🎯 Success Criteria

- [ ] Form submission creates pending record
- [ ] Manual sync button works
- [ ] Console shows detailed sync logs
- [ ] Backend receives and stores data
- [ ] Records move to "Synced" column
- [ ] Auto-sync works when coming online
- [ ] No CORS or network errors
