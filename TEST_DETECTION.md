# 🧪 Testing Detection System

## How to Test if Detection is Working

### **Step 1: Open Browser Console**
1. Go to http://localhost:3001
2. Press `F12` or `Cmd+Option+I` (Mac) to open DevTools
3. Click on the **Console** tab

### **Step 2: Test Normal Typing**
1. Click on the **Name** field
2. Type slowly: "John Doe" (one letter at a time)
3. **Watch the console** - you should see:
   ```
   ⌨️ Keystroke in name: J Events: 1
   ⌨️ Keystroke in name: o Events: 3
   ⌨️ Keystroke in name: h Events: 5
   ...
   🔍 Features detected for name: {typingSpeed: "4.50", timeSpent: "2.00s", pasteCount: 0, ...}
   ✅ Validation result for name: {isValid: true, suspicious: false, score: "0.10", ...}
   ```

### **Step 3: Test Paste Detection**
1. Copy some text: "Test User"
2. Click on the **Email** field
3. Press `Cmd+V` (Mac) or `Ctrl+V` (Windows) to paste
4. **Watch the console** - you should see:
   ```
   📋 PASTE detected in email! Total pastes: 1
   🔍 Features detected for email: {typingSpeed: "50.00", pasteCount: 1, ...}
   ✅ Validation result for email: {suspicious: true, score: "0.60", ...}
   ```

### **Step 4: Test Fast Typing (Suspicious)**
1. Use the **Demo Mode** button: "⚠️ Suspicious Behavior"
2. **Watch the console** - you should see:
   ```
   🔍 Features detected for name: {typingSpeed: "30.00", hasRapidTyping: true, ...}
   ✅ Validation result for name: {suspicious: true, score: "0.75", ...}
   ```

### **Step 5: Test Form Submission**
1. Fill all fields
2. Click **Submit Form**
3. **Watch the console** - you should see:
   ```
   📝 Submitting form: {
     status: "flagged",  // or "pending"
     hasSuspicious: true,
     validationScores: [
       {field: "name", score: 0.75, suspicious: true},
       {field: "email", score: 0.60, suspicious: true},
       ...
     ]
   }
   ```

### **Step 6: Check Records Tab**
1. Click on the **Records** tab
2. Look for your submission in:
   - **Pending** column (if score < 0.5)
   - **Flagged** column (if score > 0.5)

---

## 🔍 What to Look For

### **Detection IS Working If You See:**
✅ Console logs with keystroke events
✅ Feature detection logs with typing speed, paste count
✅ Validation results with scores
✅ Different scores for typing vs pasting
✅ Records appearing in Pending/Flagged columns
✅ Graph visualization updating in real-time

### **Detection NOT Working If:**
❌ No console logs appear when typing
❌ All scores are 0.00
❌ Paste events not detected
❌ Graph shows no data
❌ All records go to "Pending" regardless of behavior

---

## 🎯 Expected Scores

| Behavior | Expected Score | Status |
|----------|---------------|--------|
| Normal typing (5 c/s) | 0.05 - 0.15 | Pending ⏳ |
| Moderate typing (10 c/s) | 0.20 - 0.35 | Pending ⏳ |
| Fast typing (20+ c/s) | 0.50 - 0.70 | Flagged 🚩 |
| 1 paste | 0.30 - 0.45 | Pending ⏳ |
| 2+ pastes | 0.55 - 0.80 | Flagged 🚩 |
| Very fast (<500ms) | 0.60 - 0.85 | Flagged 🚩 |

---

## 🐛 Troubleshooting

**If nothing appears in console:**
1. Make sure DevTools Console is open
2. Refresh the page (Cmd+R / Ctrl+R)
3. Check if there are any errors in console
4. Try typing in a field again

**If scores are always 0:**
- The feature extraction might not be running
- Check if FieldMonitor is properly attached to inputs
- Look for JavaScript errors in console

**If all records are "Pending":**
- Type very fast or paste multiple times
- Use the "Suspicious Behavior" demo button
- Check if validation threshold is set correctly (should be 0.5)
