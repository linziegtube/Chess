# ChessManual — Self-Hosted Multiplayer Server

## Deploy to Render (Free)
1. Upload this folder to a new GitHub repository.
2. Go to https://dashboard.render.com and click **New → Web Service**.
3. Connect your GitHub repository.
4. Use these settings:
   - **Language / Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Click **Deploy Web Service**. Once live, open your `https://<your-app>.onrender.com` URL on your computer and your friend's iPad, tap **Online 2P**, create a room, and join with the 5-letter code!

## Run Locally on Your Own Wi-Fi
```bash
npm install
npm start
```
Then open `http://<your-computer-ip>:3000` on any iPad or phone on the same Wi-Fi.
