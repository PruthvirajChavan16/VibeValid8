# 🚩 Flagging Detection Test

## ✅ NEW FEATURE ADDED:

**Submit Status Indicator** - Shows if form will be flagged BEFORE you submit!

---

## 🧪 STEP-BY-STEP TEST:

### **Test 1: Normal Submission (Should be PENDING)**

1. **Refresh browser** (Cmd+R)
2. Click **"🔄 Clear Form"** button
3. Type normally in all fields:
   - Name: "John Doe" (type slowly)
   - Email: "john@example.com" (type slowly)
   - Age: "25" (type)
   - Phone: "+1 555 1234" (type)

4. **Look above Submit button:**
   - Should see: ✅ "This form will be marked as PENDING"

5. **Click Submit**
6. **Check Console** (F12):
   - Should see: `status: "pending"`
   - Should see: `hasSuspicious: false`

7. **Go to Records tab**
   - Should appear in **PENDING** column (blue)

---

### **Test 2: Suspicious Submission (Should be FLAGGED)**

1. Click **"🔄 Clear Form"** button
2. Click **"⚠️ Suspicious Behavior"** button
3. Wait 2 seconds for data to populate

4. **Look above Submit button:**
   - Should see: ⚠️ "This form will be FLAGGED for review"

5. **Click Submit**
6. **Check Console** (F12):
   - Should see: `status: "flagged"`
   - Should see: `hasSuspicious: true`
   - Should see scores > 0.4

7. **Go to Records tab**
   - Should appear in **FLAGGED** column (orange)

---

### **Test 3: Manual Paste Test (Should be FLAGGED)**

1. Click **"🔄 Clear Form"** button
2. Type normally in Name: "John Doe"
3. **Copy and paste** in Email: "test@test.com"
4. **Copy and paste** in Age: "25"
5. **Copy and paste** in Phone: "1234567890"

6. **Look above Submit button:**
   - Should see: ⚠️ "This form will be FLAGGED"

7. **Click Submit**
8. **Go to Records tab**
   - Should appear in **FLAGGED** column

---

## 🔍 WHAT TO CHECK:

### **In Browser Console (F12):**

When you submit, look for:
```javascript
📝 Submitting form: {
  status: "flagged",  // or "pending"
  hasSuspicious: true,  // or false
  validationScores: [
    {field: "name", score: 0.15, suspicious: false},
    {field: "email", score: 0.65, suspicious: true},
    ...
  ]
}
```

### **Visual Indicators:**

**Before Submit:**
- ✅ Green box = Will be PENDING
- ⚠️ Orange box = Will be FLAGGED

**After Submit:**
- Toast notification shows status
- Records tab shows in correct column

---

## 🎯 SCORING GUIDE:

### **What Makes It Flagged:**

**Score > 0.4 = FLAGGED**

- 2+ pastes = 0.3+
- Typing speed > 25 c/s = 0.3
- Rapid typing (< 50ms) = 0.35
- Fast completion (< 300ms) = 0.35
- Irregular patterns = 0.25

### **Examples:**

**Normal typing:**
- Score: 0.05 - 0.15
- Status: PENDING ✅

**One paste:**
- Score: 0.15 - 0.25
- Status: PENDING (warning)

**Multiple pastes:**
- Score: 0.4 - 0.6
- Status: FLAGGED 🚩

**Suspicious behavior button:**
- Score: 0.7 - 0.9
- Status: FLAGGED 🚩

---

## 🐛 TROUBLESHOOTING:

### **If nothing appears in Flagged column:**

1. **Check console logs** - Is `hasSuspicious: true`?
2. **Check validation scores** - Are any > 0.4?
3. **Try Suspicious Behavior button** - Should definitely flag
4. **Clear form and try again**

### **If everything is flagged:**

1. **Clear form** (🔄 button)
2. **Type slowly** - Don't paste
3. **Check scores in console** - Should be < 0.4

### **If status indicator doesn't show:**

1. **Type in at least one field** first
2. **Wait for validation** to run
3. **Check if badges appear** (Detection Active)

---

## 📊 EXPECTED RESULTS:

### **Suspicious Behavior Button:**
- ✅ Shows orange/red badges
- ✅ Shows "Will be FLAGGED" message
- ✅ Submits to FLAGGED column
- ✅ Console shows `status: "flagged"`

### **Normal Typing:**
- ✅ Shows green indicators
- ✅ Shows "Will be PENDING" message
- ✅ Submits to PENDING column
- ✅ Console shows `status: "pending"`

---

## 🎬 FOR DEMO:

### **Show Flagging Working:**

1. **Clear form**
2. Say: "Let me show you the flagging system"
3. **Click Suspicious Behavior**
4. **Point to orange box**: "See? It's telling me this will be flagged"
5. **Click Submit**
6. **Go to Records tab**
7. **Point to Flagged column**: "And there it is - flagged for review!"

---

**TEST IT NOW! 🚀**

Open browser console (F12) to see detailed logs!
