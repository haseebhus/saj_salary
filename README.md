# SAJ Salary
1. Firebase: new project (free Spark) > Web app > paste its config into config.js.
2. Authentication > enable Email/Password > add your admin user (strong password) BEFORE going live.
3. Put that email in config.js (ADMIN_EMAIL) and in firestore.rules. Create Firestore, publish the rules.
4. Upload to a PRIVATE GitHub repo and import into Vercel (preset: Other).
5. Sign in > Import > salary workbook, then pick the month and import the punch record.
6. Staff page: set Quddus "Grace minutes" to 0 (sheet In time is 08:45).
7. Events: add "Vacation" (with staff called on duty) and "Only In punch day".
Never upload salary sheets to GitHub.
