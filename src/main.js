import { loadAllAssets, areAssetsLoaded } from './core/assets.js';
import { ctx } from './core/renderer.js';
import { stageManager } from './core/stageManager.js';
import { initGlobalInputs } from './core/input.js';

// Register Stages (add Chapter 2 stages like WORLD_2_1 here!)
import { titleStage } from './stages/titleStage.js';
import { introCutsceneStage } from './stages/introCutsceneStage.js';
import { world1_1Stage } from './stages/world1_1/world1_1Stage.js';
import { world1_2Stage } from './stages/world1_2/world1_2Stage.js';
import { cutscene1_2To1_3Stage } from './stages/cutscene1_2To1_3Stage.js';
import { world1_3Stage } from './stages/world1_3/world1_3Stage.js';
import { world1_4Stage } from './stages/world1_4/world1_4Stage.js';
import { cutscene1_4To2_1Stage } from './stages/cutscene1_4To2_1Stage.js';
import { world2_1Stage } from './stages/world2_1/world2_1Stage.js';
import { cutscene2_1To2_2Stage } from './stages/cutscene2_1To2_2Stage.js';
import { world2_2Stage } from './stages/world2_2/world2_2Stage.js';
import { cutscene2_2To2_3Stage } from './stages/cutscene2_2To2_3Stage.js';
import { world2_3Stage } from './stages/world2_3/world2_3Stage.js';
import { cutscene2_3To2_4Stage } from './stages/cutscene2_3To2_4Stage.js';
import { world2_4Stage } from './stages/world2_4/world2_4Stage.js';
import { cutscene2_4To2_5Stage } from './stages/cutscene2_4To2_5Stage.js';
import { world2_5Stage } from './stages/world2_5/world2_5Stage.js';
import { cutscene2_5Part1ToPart2Stage } from './stages/cutscene2_5Part1ToPart2Stage.js';
import { world2_5P2Stage } from './stages/world2_5_p2/world2_5P2Stage.js';

stageManager.register('TITLE', titleStage);
stageManager.register('INTRO_CUTSCENE', introCutsceneStage);
stageManager.register('WORLD_1_1', world1_1Stage);
stageManager.register('WORLD_1_2', world1_2Stage);
stageManager.register('CUTSCENE_1_2_TO_1_3', cutscene1_2To1_3Stage);
stageManager.register('WORLD_1_3', world1_3Stage);
stageManager.register('WORLD_1_4', world1_4Stage);
stageManager.register('CUTSCENE_1_4_TO_2_1', cutscene1_4To2_1Stage);
stageManager.register('WORLD_2_1', world2_1Stage);
stageManager.register('CUTSCENE_2_1_TO_2_2', cutscene2_1To2_2Stage);
stageManager.register('WORLD_2_2', world2_2Stage);
stageManager.register('CUTSCENE_2_2_TO_2_3', cutscene2_2To2_3Stage);
stageManager.register('WORLD_2_3', world2_3Stage);
stageManager.register('CUTSCENE_2_3_TO_2_4', cutscene2_3To2_4Stage);
stageManager.register('WORLD_2_4', world2_4Stage);
stageManager.register('CUTSCENE_2_4_TO_2_5', cutscene2_4To2_5Stage);
stageManager.register('WORLD_2_5', world2_5Stage);
stageManager.register('CUTSCENE_2_5_P1_TO_P2', cutscene2_5Part1ToPart2Stage);
stageManager.register('WORLD_2_5_P2', world2_5P2Stage);

initGlobalInputs();

let lastTime = performance.now();
function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (areAssetsLoaded()) {
    stageManager.update(dt);
    stageManager.render(ctx);
  }
  requestAnimationFrame(gameLoop);
}

loadAllAssets().then(() => {
  titleStage.initVisuals();
  stageManager.goTo('TITLE', { transition: false });
  requestAnimationFrame(gameLoop);
});
