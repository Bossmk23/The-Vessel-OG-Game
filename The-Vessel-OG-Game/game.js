const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth * 0.6,
    height: window.innerHeight,
    backgroundColor: '#081421',

    scene: {
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

let vessel;
let fill;
let cursors;

let particles = [];
let stars = [];

let fragmentCount = 0;
let fragmentText;

let vesselFill = 0;
let vesselMax = 50;

let cracked = false;
let crackTime = 0;

let leakRate = 0;

let crackText;

let integrityText;

let integrityBarBg;
let integrityBar;

let leakVisual;
let timerText;
let particleSpawner;

let gameStartTime = 0;
let gameFinished = false;

const vesselSpeed = 6.6;
const particleSpeed = 1.8;
const analysisStartTime = 60;
const gameDuration = 120;

function create() {

    gameStartTime =
        this.time.now;

    cursors =
        this.input.keyboard.createCursorKeys();

    // ===================
    // STARFIELD
    // ===================

    for(let i = 0; i < 100; i++){

        const star = this.add.circle(
            Phaser.Math.Between(
                0,
                this.scale.width
            ),
            Phaser.Math.Between(
                0,
                this.scale.height
            ),
            Phaser.Math.Between(
                1,
                2
            ),
            0xffffff,
            0.7
        );

        stars.push(star);
    }

    // ===================
    // TITLE
    // ===================

    this.add.text(
        this.scale.width/2 - 90,
        20,
        "THE VESSEL",
        {
            fontSize: "32px",
            color: "#ffffff"
        }
    );

    // ===================
    // INTEGRITY TEXT
    // ===================

    integrityText =
        this.add.text(
            20,
            20,
            "Integrity: 0%",
            {
                fontSize: "22px",
                color: "#ffffff"
            }
        );

    timerText =
        this.add.text(
            this.scale.width - 150,
            20,
            "Time: 2:00",
            {
                fontSize: "20px",
                color: "#ffffff"
            }
        );

    fragmentText =
        this.add.text(
            20,
            50,
            "Fragments: 0",
            {
                fontSize: "20px",
                color: "#ffffff"
            }
        );

    // ===================
    // VERTICAL BAR
    // ===================

    integrityBarBg =
        this.add.rectangle(
            50,
            this.scale.height/2,
            25,
            300,
            0x333333
        );

    integrityBar =
        this.add.rectangle(
            50,
            this.scale.height/2 + 150,
            20,
            0,
            0x7df9ff
        );

    // ===================
    // MESSAGE
    // ===================

    crackText =
        this.add.text(
            this.scale.width/2 - 180,
            70,
            "",
            {
                fontSize: "24px",
                color: "#ff6666"
            }
        );

    // ===================
    // VESSEL
    // ===================

    vessel =
        this.add.rectangle(
            this.scale.width/2,
            this.scale.height - 120,
            90,
            140
        );

    vessel.setStrokeStyle(
        3,
        0xffffff
    );

    fill =
        this.add.rectangle(
            this.scale.width/2,
            vessel.y + 65,
            80,
            0,
            0x7df9ff
        );

    leakVisual =
        this.add.circle(
            vessel.x,
            vessel.y + 62,
            4,
            0xff6666,
            0.85
        );

    leakVisual.setVisible(false);

    // ===================
    // PARTICLE SPAWN
    // ===================

    particleSpawner =
        this.time.addEvent({

        delay: 1800,

        callback: () => {

            if(gameFinished){
                return;
            }

            const particle =
                this.add.circle(
                    Phaser.Math.Between(
                        80,
                        this.scale.width - 80
                    ),
                    0,
                    8,
                    0xffffff
                );

            particles.push(
                particle
            );

        },

        loop: true

    });

}

function update() {

    if(gameFinished){
        return;
    }

    const totalElapsed =
        (this.time.now -
        gameStartTime) / 1000;

    updateTimer(totalElapsed);

    if(totalElapsed >= gameDuration){
        finishGame(this);
        return;
    }

    if(totalElapsed >= analysisStartTime && !cracked){
        startLeak(this);
    }

    // ===================
    // MOVE VESSEL
    // ===================

    if(cursors.left.isDown){

        vessel.x -= vesselSpeed;
        fill.x -= vesselSpeed;
    }

    if(cursors.right.isDown){

        vessel.x += vesselSpeed;
        fill.x += vesselSpeed;
    }

    // ===================
    // SCREEN LIMITS
    // ===================

    if(vessel.x < 70){

        fill.x += (70 - vessel.x);
        vessel.x = 70;
    }

    if(vessel.x > this.scale.width - 70){

        fill.x -= (
            vessel.x -
            (this.scale.width - 70)
        );

        vessel.x =
            this.scale.width - 70;
    }

    leakVisual.x =
        vessel.x;

    leakVisual.y =
        vessel.y + 62;

    // ===================
    // PARTICLES
    // ===================

    particles.forEach((particle,index)=>{

        particle.y += particleSpeed;

        if(

            particle.y > vessel.y - 70 &&
            particle.y < vessel.y + 70 &&

            particle.x > vessel.x - 45 &&
            particle.x < vessel.x + 45

        ){

            particle.destroy();

            particles.splice(
                index,
                1
            );

            fragmentCount++;

            vesselFill += 5;

            if(
                vesselFill >
                vesselMax
            ){
                vesselFill =
                    vesselMax;
            }

            updateVisuals();

        }

        if(
            particle.y >
            this.scale.height
        ){

            particle.destroy();

            particles.splice(
                index,
                1
            );
        }

    });

    // ===================
    // FIRST CRACK
    // ===================

    if(
        vesselFill >= vesselMax &&
        !cracked
    ){
        startLeak(this);
    }

    // ===================
    // CRACK STAGES
    // ===================

    if(cracked){

        const elapsed =
            (this.time.now -
             crackTime) / 1000;

        if(elapsed > 15){

            leakRate = 0.06;

            crackText.setText(
                "The crack is widening."
            );
        }

        if(elapsed > 30){

            leakRate = 0.12;

            crackText.setText(
                "The vessel is failing."
            );
        }

        if(elapsed > 45){

            leakRate = 0.20;

            crackText.setText(
                "Containment is impossible."
            );
        }

        if(totalElapsed > analysisStartTime){

            const analysisProgress =
                Math.min(
                    1,
                    (totalElapsed - analysisStartTime) /
                    (gameDuration - analysisStartTime)
                );

            leakRate =
                Math.max(
                    leakRate,
                    0.08 + analysisProgress * 0.24
                );

            leakVisual.setVisible(true);

            leakVisual.setRadius(
                5 + analysisProgress * 22
            );

            crackText.setText(
                "The leak is growing. Track your focus."
            );
        }

        vesselFill -= leakRate;

        if(vesselFill < 0){
            vesselFill = 0;
        }

        updateVisuals();
    }

}

function startLeak(scene){

    cracked = true;

    crackTime =
        scene.time.now;

    leakRate = 0.03;

    vessel.setStrokeStyle(
        4,
        0xaa4444
    );

    leakVisual.setVisible(true);

    crackText.setText(
        "A crack has appeared."
    );
}

function updateTimer(totalElapsed){

    const remaining =
        Math.max(
            0,
            gameDuration - totalElapsed
        );

    const minutes =
        Math.floor(remaining / 60);

    const seconds =
        Math.floor(remaining % 60);

    timerText.setText(
        "Time: " +
        minutes +
        ":" +
        seconds.toString().padStart(2, "0")
    );
}

function finishGame(scene){

    gameFinished = true;

    if(particleSpawner){
        particleSpawner.remove(false);
    }

    particles.forEach((particle)=>{
        particle.destroy();
    });

    particles = [];

    crackText.setText(
        "Finish Game"
    );

    crackText.setPosition(
        scene.scale.width/2 - 95,
        scene.scale.height/2 - 20
    );

    crackText.setStyle({
        fontSize: "36px",
        color: "#ffffff"
    });
}

function updateVisuals(){

    fill.height =
        vesselFill * 2.6;

    fill.y =
        vessel.y +
        65 -
        fill.height / 2;

    const percent =
        Math.floor(
            (vesselFill /
            vesselMax) * 100
        );

    integrityText.setText(
        "Integrity: " +
        percent +
        "%"
    );

    fragmentText.setText(
        "Fragments: " +
        fragmentCount
    );

    integrityBar.height =
        percent * 3;

    integrityBar.y =
        (game.scale.height/2 + 150)
        -
        integrityBar.height/2;
}
