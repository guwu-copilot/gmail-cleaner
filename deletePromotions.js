const fs = require("fs");
const { google } = require("googleapis");
const readline = require("readline");

const SCOPES = ["https://www.googleapis.com/auth/gmail.modify"];
const TOKEN_PATH = "token.json";

const credentials = require("./credentials.json");
const { client_secret, client_id, redirect_uris } = credentials.installed;

const oAuth2Client = new google.auth.OAuth2(
  client_id,
  client_secret,
  redirect_uris[0]
);

function authorize() {
  if (fs.existsSync(TOKEN_PATH)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH));
    oAuth2Client.setCredentials(token);
    return Promise.resolve(oAuth2Client);
  }

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
  });

  console.log("Authorize this app by visiting this url:");
  console.log(authUrl);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question("Enter the code from that page here: ", (code) => {
      rl.close();
      oAuth2Client.getToken(code).then(({ tokens }) => {
        oAuth2Client.setCredentials(tokens);
        fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
        console.log("Token stored to", TOKEN_PATH);
        resolve(oAuth2Client);
      });
    });
  });
}

async function main() {
  const auth = await authorize();

  const gmail = google.gmail({
    version: "v1",
    auth,
  });

  let totalDeleted = 0;

  while (true) {
  const res = await gmail.users.messages.list({
    userId: "me",
    q: "category:promotions",
    maxResults: 100,
  });

  if (!res.data.messages) break;

  const ids = res.data.messages.map((m) => m.id);

  for (const id of ids) {
    await gmail.users.messages.trash({
      userId: "me",
      id: id,
    });
  }

  totalDeleted += ids.length;
  console.log("Deleted:", totalDeleted);
}

  console.log("Finished deleting promotion emails:", totalDeleted);
}

main();