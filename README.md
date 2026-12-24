# 노지마루 성탄특선 2026

A one-page Christmas menu to look through: thirteen dishes, their hosts, and a greeting at the end.

## Run it

```bash
npm install
npm run dev
```

## Put it on Cloudflare

```bash
npx cf auth login
npm run deploy
```

Once you know the address, set `VITE_SITE_URL` in `.env` (for example `https://menu.example.com`) and deploy again.
Without it, KakaoTalk shows the link but not the cover picture.

## Change things

| What | Where |
| --- | --- |
| Dishes, what the animals say, who hosts which course, the greeting | `src/data/menu.ts` |
| Stamps, animals, 3D models | `public/dishes`, `public/cast`, `public/models` |
| Colours and layout (`--max` is the widest the page gets) | `src/styles.css` |
| How the 3D animals move | `src/three/rig.ts` |

Speech bubbles are the `says` lines in `menu.ts`. Each line is one thing an animal says, and ` / ` marks where the bubble
breaks it into pieces. The small button next to a name opens all of them at once.
In a group, `mouths` says where each line comes from. `turn` makes two of them answer each other, like 미지 and 소미. Whoever jumps, like 쿠, carries the bubble along. The penguins' song is `chant`.

The patterns behind the animals are [Tabbied](https://tabbied.com/docs/) designs. Each section's `backdrop` in `menu.ts`
holds its design, colors and seed; a new seed gives a new arrangement. A design not used yet also needs one import in
`src/components/Backdrop.tsx`.

An animal with a `model` floats in 3D. One without floats as a cut-out picture. To upgrade one, add its GLB to
`public/models` and a `model` line in `menu.ts`.

## The 3D animals

They were made with Seed3D 3.0 on Kie.ai from a front and a back picture. The grumpy little chipmunk is the smiling one
with a repainted face and redder fur. The chef's eyebrows and the whites of his eyes were painted in afterwards. The meerkats are one model five times over,
and the penguins are still pictures. 미지 and 소미 had a ball-shaped highlight
pressed back into each eye, 붱이 and 마멋 had a stray second pair of feet smoothed away, and 파랑새 and
피피새 got their tail feathers added, before step 1. To add another animal:

1. Shrink the model. Seed3D files arrive at about 60 MB with flat colours; this gets one under 1 MB and bakes in soft
   shadows.

   ```bash
   node tools/optimize-glb.mjs model.glb public/models/name.glb 0.03 0.001 1024 1.1
   ```

2. Start `npm run dev`, open `/tools/measure.html?m=/models/name.glb` and read off where the neck, ears, arms, tail and
   eyes are. Write them down in `tools/rigs/name.json`, starting from a copy of `sunny.json`.
   `extras` holds its temperament: `talk` for somebody who never stops, `weep`, `climb`, `scan`, `peek`, `greet` and so on. They
   are explained at the top of `src/three/rig.ts`.

3. Shrink it again with that file at the end. The model now has bones and eyelids, and comes to life on the page.

   ```bash
   node tools/optimize-glb.mjs model.glb public/models/name.glb 0.03 0.001 1024 1.1 tools/rigs/name.json
   ```

A model without a rig file still floats and sways. Everything stands still for people who ask their device for
less motion.
