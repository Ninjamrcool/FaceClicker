class GameScene extends Phaser.Scene {
    constructor() {
        super('GameScene');
    }

    preload() {
        const colors = ['blue', 'green', 'pink', 'purple', 'yellow'];
        const shapes = ['circle', 'rhombus', 'square'];
        for (const color of colors) {
            for (const shape of shapes) {
                this.load.image(`${color}_body_${shape}`, `assets/${color}_body_${shape}.png`);
            }
        }
        this.load.image('face_smile_open', 'assets/face_smile_open_eye.png');
        this.load.image('face_smile_closed', 'assets/face_smile_closed_eye.png');
        this.load.image('face_frown_open', 'assets/face_frown_open_eye.png');
        this.load.image('face_frown_closed', 'assets/face_frown_closed_eye.png');
        this.load.image('face_grimace_open', 'assets/face_grimace_open_eye.png');
    }

    create() {
        this.round = 0;
        this.score = 0;
        this.currentStreak = 0;
        this.bestStreak = 0;
        this.characters = [];
        this.clickedCorrect = 0;
        this.totalCorrect = 0;
        this.roundActive = false;

        this.drawBackground();

        this.promptConfigs = [
            { trait: 'expression', values: ['smile', 'frown', 'grimace'], labels: { smile: 'smiling', frown: 'frowning', grimace: 'grimacing' }, noun: 'faces' },
            { trait: 'bodyColor', values: ['blue', 'green', 'pink', 'purple', 'yellow'], labels: { blue: 'blue', green: 'green', pink: 'pink', purple: 'purple', yellow: 'yellow' }, noun: 'bodies' },
            { trait: 'bodyShape', values: ['circle', 'rhombus', 'square'], labels: { circle: 'circular', rhombus: 'diamond-shaped', square: 'square' }, noun: 'bodies' },
            { trait: 'eyeState', values: ['open', 'closed'], labels: { open: 'open-eye', closed: 'closed-eye' }, noun: 'faces' },
        ];

        this.startRound();
    }

    drawBackground() {
        const bg = this.add.graphics();
        bg.fillGradientStyle(0xf0f0fa, 0xf0f0fa, 0xdcdcf0, 0xdcdcf0);
        bg.fillRect(0, 0, 800, 600);
        bg.setDepth(-1);
    }

    startRound() {
        this.round++;
        this.characters = [];
        this.clickedCorrect = 0;
        this.roundActive = false;

        if (this.roundGroup) this.roundGroup.destroy(true);
        this.roundGroup = this.add.group();

        this.drawBackground();

        let cols, rows;
        if (this.round <= 3) { cols = 3; rows = 3; }
        else if (this.round <= 6) { cols = 4; rows = 3; }
        else { cols = 4; rows = 4; }

        const total = cols * rows;

        let availablePrompts;
        if (this.round <= 2) availablePrompts = [this.promptConfigs[0]];
        else if (this.round <= 4) availablePrompts = [this.promptConfigs[0], this.promptConfigs[1]];
        else if (this.round <= 6) availablePrompts = [this.promptConfigs[0], this.promptConfigs[1], this.promptConfigs[2]];
        else availablePrompts = this.promptConfigs;

        const promptConfig = Phaser.Utils.Array.GetRandom(availablePrompts);
        const targetValue = Phaser.Utils.Array.GetRandom(promptConfig.values);
        this.currentTrait = promptConfig.trait;
        this.currentTarget = targetValue;

        const promptText = `Click all ${promptConfig.labels[targetValue]} ${promptConfig.noun}!`;

        const minCorrect = 2;
        const maxCorrect = Math.max(minCorrect, Math.min(total - 2, Math.ceil(total * 0.4)));
        const numCorrect = Phaser.Math.Between(minCorrect, maxCorrect);
        this.totalCorrect = numCorrect;

        const charDataList = [];
        for (let i = 0; i < numCorrect; i++) {
            charDataList.push(this.generateCharacter(promptConfig.trait, targetValue, true));
        }
        for (let i = 0; i < total - numCorrect; i++) {
            charDataList.push(this.generateCharacter(promptConfig.trait, targetValue, false));
        }
        Phaser.Utils.Array.Shuffle(charDataList);

        const topBarH = 90;
        const pad = 10;
        const availW = 800 - pad * 2;
        const availH = 600 - topBarH - pad;
        const cellW = availW / cols;
        const cellH = availH / rows;
        const bodyDW = Math.min(cellW * 0.6, 110);
        const bodyDH = Math.min(cellH * 0.7, 130);

        const promptObj = this.add.text(400, 22, promptText, {
            fontSize: '26px',
            fontFamily: 'Arial, sans-serif',
            color: '#2c2c54',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        this.roundGroup.add(promptObj);

        this.progressText = this.add.text(400, 55, `${this.clickedCorrect} / ${this.totalCorrect}`, {
            fontSize: '16px',
            fontFamily: 'Arial, sans-serif',
            color: '#999'
        }).setOrigin(0.5);
        this.roundGroup.add(this.progressText);

        this.scoreText = this.add.text(12, 6, `Score: ${this.score}`, {
            fontSize: '16px',
            fontFamily: 'Arial, sans-serif',
            color: '#555'
        });
        this.roundGroup.add(this.scoreText);

        this.roundText = this.add.text(788, 6, `Round ${this.round}`, {
            fontSize: '16px',
            fontFamily: 'Arial, sans-serif',
            color: '#555'
        }).setOrigin(1, 0);
        this.roundGroup.add(this.roundText);

        this.streakText = this.add.text(12, 26, `Streak: ${this.currentStreak}  Best: ${this.bestStreak}`, {
            fontSize: '13px',
            fontFamily: 'Arial, sans-serif',
            color: '#999'
        });
        this.roundGroup.add(this.streakText);

        for (let i = 0; i < charDataList.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = pad + cellW / 2 + col * cellW;
            const y = topBarH + cellH / 2 + row * cellH;
            this.placeCharacter(charDataList[i], x, y, bodyDW, bodyDH, promptConfig.trait, targetValue);
        }

        this.roundGroup.getChildren().forEach((child, i) => {
            child.setAlpha(0);
            this.tweens.add({
                targets: child,
                alpha: 1,
                duration: 300,
                delay: i * 12
            });
        });

        const totalDelay = 300 + this.roundGroup.getChildren().length * 12 + 150;
        this.time.delayedCall(totalDelay, () => { this.roundActive = true; });
    }

    generateCharacter(trait, targetValue, isCorrect) {
        const colors = ['blue', 'green', 'pink', 'purple', 'yellow'];
        const shapes = ['circle', 'rhombus', 'square'];
        const expressions = ['smile', 'frown', 'grimace'];
        const eyeStates = ['open', 'closed'];

        let char = {
            bodyColor: Phaser.Utils.Array.GetRandom(colors),
            bodyShape: Phaser.Utils.Array.GetRandom(shapes),
            expression: Phaser.Utils.Array.GetRandom(expressions),
            eyeState: Phaser.Utils.Array.GetRandom(eyeStates)
        };
        if (char.expression === 'grimace') char.eyeState = 'open';

        if (isCorrect) {
            char[trait] = targetValue;
            if (trait === 'eyeState' && targetValue === 'closed' && char.expression === 'grimace') {
                char.expression = Phaser.Utils.Array.GetRandom(['smile', 'frown']);
            }
            if (trait === 'expression' && char.expression === 'grimace') {
                char.eyeState = 'open';
            }
        } else {
            if (trait === 'expression') {
                const wrong = expressions.filter(e => e !== targetValue);
                char.expression = Phaser.Utils.Array.GetRandom(wrong);
                if (char.expression === 'grimace') char.eyeState = 'open';
            } else if (trait === 'bodyColor') {
                const wrong = colors.filter(c => c !== targetValue);
                char.bodyColor = Phaser.Utils.Array.GetRandom(wrong);
            } else if (trait === 'bodyShape') {
                const wrong = shapes.filter(s => s !== targetValue);
                char.bodyShape = Phaser.Utils.Array.GetRandom(wrong);
            } else if (trait === 'eyeState') {
                if (targetValue === 'open') {
                    char.eyeState = 'closed';
                    char.expression = Phaser.Utils.Array.GetRandom(['smile', 'frown']);
                } else {
                    char.eyeState = 'open';
                }
            }
        }
        return char;
    }

    placeCharacter(charData, x, y, bodyW, bodyH, trait, targetValue) {
        const bodyKey = `${charData.bodyColor}_body_${charData.bodyShape}`;
        const faceKey = `face_${charData.expression}_${charData.eyeState}`;
        const isCorrect = charData[trait] === targetValue;

        const body = this.add.image(x, y, bodyKey).setDisplaySize(bodyW, bodyH);
        const face = this.add.image(x, y, faceKey).setDisplaySize(bodyW * 0.7, bodyH * 0.7);
        body.setInteractive({ useHandCursor: true });
        face.setInteractive({ useHandCursor: true });
        this.roundGroup.add(body);
        this.roundGroup.add(face);

        const charEntry = { body, face, isCorrect, clicked: false };
        this.characters.push(charEntry);

        const handleClick = () => {
            if (!this.roundActive || charEntry.clicked) return;
            if (isCorrect) {
                this.onCorrectClick(charEntry, x, y);
            } else {
                this.onWrongClick(charEntry);
            }
        };

        body.on('pointerdown', handleClick);
        face.on('pointerdown', handleClick);
    }

    onCorrectClick(entry, x, y) {
        entry.clicked = true;
        this.clickedCorrect++;
        this.score += 10 * this.round;
        this.currentStreak++;
        if (this.currentStreak > this.bestStreak) this.bestStreak = this.currentStreak;

        this.scoreText.setText(`Score: ${this.score}`);
        this.streakText.setText(`Streak: ${this.currentStreak}  Best: ${this.bestStreak}`);
        this.progressText.setText(`${this.clickedCorrect} / ${this.totalCorrect}`);

        entry.body.removeInteractive();
        entry.face.removeInteractive();

        const points = 10 * this.round;
        const floatText = this.add.text(x, y - 30, `+${points}`, {
            fontSize: '18px',
            fontFamily: 'Arial, sans-serif',
            color: '#27ae60',
            fontStyle: 'bold'
        }).setOrigin(0.5);
        this.tweens.add({
            targets: floatText,
            y: y - 70,
            alpha: 0,
            duration: 600,
            ease: 'Power1',
            onComplete: () => floatText.destroy()
        });

        this.tweens.add({
            targets: [entry.body, entry.face],
            alpha: 0,
            scaleX: 0.2,
            scaleY: 0.2,
            duration: 350,
            ease: 'Back.In'
        });

        if (this.clickedCorrect >= this.totalCorrect) {
            this.roundActive = false;
            this.score += 50;
            this.scoreText.setText(`Score: ${this.score}`);
            this.time.delayedCall(600, () => this.showRoundResult(true));
        }
    }

    onWrongClick(entry) {
        this.roundActive = false;
        this.currentStreak = 0;
        this.streakText.setText(`Streak: 0  Best: ${this.bestStreak}`);

        this.cameras.main.flash(400, 255, 60, 60);
        this.cameras.main.shake(250, 0.01);

        entry.body.setTint(0xff4444);
        entry.face.setTint(0xff4444);

        this.tweens.add({
            targets: [entry.body, entry.face],
            angle: 8,
            duration: 60,
            yoyo: true,
            repeat: 5,
            onComplete: () => {
                entry.body.setAngle(0);
                entry.face.setAngle(0);
            }
        });

        this.characters.forEach(c => {
            if (c.isCorrect && !c.clicked) {
                c.body.setTint(0x44dd44);
                c.face.setTint(0x44dd44);
                c.body.removeInteractive();
                c.face.removeInteractive();

                this.tweens.add({
                    targets: [c.body, c.face],
                    alpha: { from: 1, to: 0.5 },
                    scaleX: 1.15,
                    scaleY: 1.15,
                    duration: 400,
                    yoyo: true,
                    repeat: -1
                });
            }
        });

        this.time.delayedCall(1500, () => this.showRoundResult(false));
    }

    showRoundResult(won) {
        const msg = won ? 'Round Clear!' : 'Wrong!';
        const color = won ? '#27ae60' : '#c0392b';

        const overlay = this.add.rectangle(400, 300, 800, 600, 0x000000, 0.35).setDepth(90);
        const resultText = this.add.text(400, 275, msg, {
            fontSize: '44px',
            fontFamily: 'Arial, sans-serif',
            color: color,
            fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(100);

        const subText = won
            ? this.add.text(400, 325, '+50 round bonus!', { fontSize: '18px', fontFamily: 'Arial, sans-serif', color: '#888' }).setOrigin(0.5).setDepth(100)
            : this.add.text(400, 325, 'Green = correct answers', { fontSize: '18px', fontFamily: 'Arial, sans-serif', color: '#888' }).setOrigin(0.5).setDepth(100);

        if (won) {
            this.cameras.main.flash(400, 100, 255, 100);
        }

        this.time.delayedCall(1300, () => {
            overlay.destroy();
            resultText.destroy();
            subText.destroy();
            this.startRound();
        });
    }
}
