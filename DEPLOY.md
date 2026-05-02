# 🚀 Guide de déploiement — NASTAR FOOD

## ✅ Prérequis

- **Hébergement avec Node.js 18+** (VPS, Cloud Server ou dédié MWS)
- Accès SSH
- Un domaine pointant vers le serveur (ex : `app.nastarfood.fr`)
- (Recommandé) PostgreSQL ou suffit SQLite si trafic léger

---

## 🅰️ OPTION 1 — VPS / Cloud / Dédié MWS

### 1) Sur ton poste — préparer le projet

```bash
# Aller dans le dossier
cd C:\Users\saidc\nfood

# Copier l'exemple d'env prod
copy .env.production.example .env.production

# Éditer .env.production avec tes vraies valeurs (SMTP MWS, JWT_SECRET, etc.)
```

### 2) Push le code (Git ou SCP)

**Via Git** (recommandé) :
```bash
git init
git add .
echo "node_modules/" > .gitignore
echo ".env" >> .gitignore
echo ".env.production" >> .gitignore
echo "*.db" >> .gitignore
echo "img/" >> .gitignore
echo "logs/" >> .gitignore
echo ".next/" >> .gitignore
git commit -m "Initial NASTAR FOOD"
git remote add origin <votre repo>
git push -u origin main
```

**Via SCP** (sans Git) :
```bash
# Depuis Windows
scp -r C:\Users\saidc\nfood user@votre-serveur-mws:/var/www/
```

### 3) Sur le serveur MWS — installation initiale

Connecte-toi en SSH puis :

```bash
# Mettre à jour
sudo apt update && sudo apt upgrade -y

# Installer Node.js 20 (via NodeSource)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Vérifier
node -v   # v20.x
npm -v

# Installer PM2 globalement (gestionnaire de process)
sudo npm install -g pm2

# Installer nginx (reverse proxy)
sudo apt install -y nginx certbot python3-certbot-nginx

# (Optionnel) PostgreSQL
sudo apt install -y postgresql
sudo -u postgres psql
# Dans psql :
CREATE DATABASE nastarfood;
CREATE USER nastar WITH ENCRYPTED PASSWORD 'votre_mdp_fort';
GRANT ALL PRIVILEGES ON DATABASE nastarfood TO nastar;
\q
```

### 4) Déployer l'app

```bash
# Aller dans le dossier
cd /var/www/nfood

# Installer les dépendances
npm ci --omit=dev || npm install --production=false

# Mettre les variables d'env
cp .env.production.example .env.production
nano .env.production
# (copier-coller les valeurs)

# Générer le client Prisma + initialiser la base
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts    # 1ère fois seulement

# Build Next.js
npm run build

# Lancer avec PM2
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup   # active le démarrage auto au reboot
```

### 5) Reverse proxy nginx + SSL

Crée `/etc/nginx/sites-available/nastarfood` :

```nginx
server {
    listen 80;
    server_name app.nastarfood.fr;

    client_max_body_size 10M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/nastarfood /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# SSL gratuit avec Let's Encrypt
sudo certbot --nginx -d app.nastarfood.fr
```

### 6) DNS chez MWS

Dans ton espace MWS → **Domaines → Zone DNS** :
- Crée un enregistrement **A** : `app` → IP de ton serveur

### 7) C'est en ligne 🎉

- 🟢 https://app.nastarfood.fr → portail client
- 🔴 https://app.nastarfood.fr/admin → portail admin

### Mises à jour ultérieures

```bash
ssh user@serveur
cd /var/www/nfood
git pull
npm ci
npx prisma generate
npx prisma db push
npm run build
pm2 reload nastar-food
```

---

## 🅱️ OPTION 2 — Mutualisé MWS (PHP only) → Vercel + DNS MWS

Si ton offre MWS est **mutualisée**, déploie l'app sur **Vercel** (gratuit) et garde MWS uniquement pour la zone DNS.

### 1) Pousser le code sur GitHub

```bash
cd C:\Users\saidc\nfood
git init && git add . && git commit -m "init"
# Crée un repo sur github.com puis :
git remote add origin https://github.com/<ton-user>/nfood.git
git push -u origin main
```

### 2) Importer dans Vercel

1. Va sur https://vercel.com → **Sign in with GitHub**
2. **New Project** → sélectionne ton repo `nfood`
3. **Framework Preset** : Next.js (auto-détecté)
4. **Environment Variables** : copier toutes les variables de `.env.production.example` (sauf SQLite — il faudra **Postgres** car Vercel est serverless)
   - Pour la BDD, utilise **Vercel Postgres** ou **Neon** (gratuit) → mettre l'URL Postgres dans `DATABASE_URL`
5. **Deploy**

### 3) DNS MWS → Vercel

Dans ton **espace MWS → Zone DNS** de ton domaine, crée :
- **CNAME** : `app` → `cname.vercel-dns.com`
- Ou **A** : pointe vers l'IP donnée par Vercel

Côté Vercel : **Settings → Domains** → ajoute `app.nastarfood.fr`. Le SSL est automatique.

### ⚠ Limites Vercel
- L'écriture de fichiers dans `/img` ne marche pas sur Vercel (lecture seule). Il faut migrer vers **Vercel Blob**, **AWS S3**, **Cloudinary**, ou **UploadThing**. Je peux te faire l'adaptation si tu choisis cette option.
- SQLite ne marche pas non plus → Postgres obligatoire.

---

## 📋 Checklist avant mise en ligne

- [ ] `.env.production` créé avec **toutes** les vraies valeurs
- [ ] `JWT_SECRET` régénéré (≥ 32 caractères) : `openssl rand -base64 32`
- [ ] **SMTP** réel configuré (test : envoyer un OTP à toi-même)
- [ ] **DATABASE** : SQLite avec backup quotidien OU PostgreSQL
- [ ] Domaine pointe vers le serveur
- [ ] **HTTPS actif** (les notifications push EXIGENT HTTPS)
- [ ] Premier compte admin créé (mot de passe changé)
- [ ] Test : commande de bout en bout
- [ ] Test : inscription + OTP
- [ ] Test : notification push (`/profil` → "Notifications push")
- [ ] Backup automatique DB + dossier `img/`

---

## 🔧 Commandes utiles

```bash
# Voir les logs en temps réel
pm2 logs nastar-food

# Redémarrer
pm2 reload nastar-food

# Statut
pm2 status

# Backup DB SQLite
cp /var/www/nfood/dev.db /backup/nastar-$(date +%F).db

# Backup PostgreSQL
pg_dump -U nastar nastarfood > /backup/nastar-$(date +%F).sql

# Voir l'usage disque
du -sh /var/www/nfood/img
```

---

## 🆘 Dépannage

| Problème | Solution |
|---|---|
| Notifications push ne marchent pas | Vérifie HTTPS (obligatoire), VAPID keys identiques entre `.env` et code, le SW est bien servi |
| Email non envoyé | Tester avec `swaks` ou `nodemailer-test` ; vérifier auth SMTP |
| 502 Bad Gateway | `pm2 status` → relancer ; vérifier port nginx → 3000 |
| Images 404 | Vérifier permissions du dossier `img/` (chmod 755) |
| Cookies rejetés | Vérifier que le domaine est en HTTPS (cookies `secure: true` en prod) |
