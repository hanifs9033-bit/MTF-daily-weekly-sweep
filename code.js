/**
 * MTF Daily Low Sweep Scanner (Mahesh Sir Style Setup)
 * This script filters stocks that swept yesterday's low and closed higher (Bullish Reversal).
 * Author: AI Trading Assistant
 */

function runDailyLowSweepScanner() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // 1. Apni us sheet ka naam yahan likhein jahan live/EOD data aata hai (e.g., 'Top 250 Turnover' ya 'Final list Volume')
  var sourceSheet = ss.getSheetByName("Final list Volume"); 
  
  // 2. Jahan filtered stocks bhejne hain, us sheet ka naam
  var targetSheet = ss.getSheetByName("MTF_Daily_Sweep_List");
  
  // Agar target sheet nahi bani hai, toh naye bana dega
  if (!targetSheet) {
    targetSheet = ss.insertSheet("MTF_Daily_Sweep_List");
    targetSheet.appendRow(["NSE Code", "Signal Date", "Low", "Prev Low", "Close", "Prev Close", "Open", "Volume", "Status"]);
    targetSheet.getRange("A1:I1").setFontWeight("bold").setBackground("#d9ead3");
  }
  
  if (!sourceSheet) {
    Logger.log("Source sheet nahi mili! Kripya naam check karein.");
    return;
  }
  
  var lastRow = sourceSheet.getLastRow();
  if (lastRow < 3) return; // Agar data nahi hai toh skip karein
  
  // Maan lete hain data Row 3 se shuru ho raha hai
  // Aapke Sheet ke columns ke mutabik niche diye gaye column indices (A=1, B=2, C=3...) ko check kar lein:
  // Maan lete hain: A=NSE Code, B=Volume, C=Prev Close, D=CMP/Close, E=Open, F=Low, G=Prev Low
  var dataRange = sourceSheet.getRange(3, 1, lastRow - 2, 8); 
  var data = dataRange.getValues();
  
  var todayStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
  
  // Purane filtered stocks ko check karne ke liye taaki duplicate entry na ho (Trade Ledger bug fix)
  var existingStocks = [];
  var targetLastRow = targetSheet.getLastRow();
  if (targetLastRow > 1) {
    existingStocks = targetSheet.getRange(2, 1, targetLastRow - 1, 1).getValues().flat();
  }

  // Loop through all stocks in source sheet
  for (var i = 0; i < data.length; i++) {
    var row = data[i];
    
    var nseCode   = row[0]; // Column A
    var volume    = row[1]; // Column B
    var prevClose = row[2]; // Column C
    var close     = row[3]; // Column D (CMP)
    var open      = row[4]; // Column E
    var low       = row[5]; // Column F (Aaj ka Low)
    var prevLow   = row[6]; // Column G (Kal ka Low)
    
    if (!nseCode) continue;
    
    // 🎯 Mahesh Sir Style Low Sweep Rules Formulation:
    var isLowSweep   = (low < prevLow);          // Rule 1: Aaj ka Low kal ke Low se neeche gaya (Sweep)
    var isCloseAbove = (close > prevClose);      // Rule 2: Closing kal ki closing se upar hui
    var isGreenBody  = (close > open);           // Rule 3: Candle Green bani
    var isLiquid     = (volume > 500000);        // Rule 4: Volume 5 Lakh se upar hai
    
    // Agar saari conditions match hoti hain aur stock pehle se list mein nahi hai
    if (isLowSweep && isCloseAbove && isGreenBody && isLiquid) {
      if (existingStocks.indexOf(nseCode) === -1) {
        // Append row to MTF List
        targetSheet.appendRow([
          nseCode, 
          todayStr, 
          low, 
          prevLow, 
          close, 
          prevClose, 
          open, 
          volume, 
          "ACTIVE / HOLD"
        ]);
        Logger.log(nseCode + " added to MTF List.");
      }
    }
  }
}
