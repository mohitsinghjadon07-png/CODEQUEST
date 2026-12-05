import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars, Sparkles, Float } from "@react-three/drei";
import * as THREE from "three";
import "./Game.css";


// ---------------- NPCs, QUESTS & ENEMIES ----------------

function QuestNPC({ position, color = "#e9bd72", title = "Traveler" }) {
  return (
    <group position={position}>
      <Float speed={1.5} rotationIntensity={0.08} floatIntensity={0.12}>
        <mesh position={[0, 2.15, 0]}>
          <octahedronGeometry args={[0.22, 0]} />
          <meshBasicMaterial color="#ffe88a" />
        </mesh>
      </Float>
      <mesh position={[0, 0.72, 0]} castShadow>
        <capsuleGeometry args={[0.34, 0.55, 5, 10]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.45, 0.03]} castShadow>
        <sphereGeometry args={[0.29, 18, 18]} />
        <meshStandardMaterial color="#dba77e" />
      </mesh>
      <mesh position={[0, 1.62, -0.02]}>
        <sphereGeometry args={[0.3, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        <meshStandardMaterial color="#49352b" />
      </mesh>
      <mesh position={[0, 0.28, 0.05]}>
        <boxGeometry args={[0.68, 0.12, 0.5]} />
        <meshStandardMaterial color="#63452f" />
      </mesh>
      <pointLight position={[0, 2.1, 0]} color="#ffe49a" intensity={0.55} distance={3} />
    </group>
  );
}

function QuestInteraction({ playerRef, onInteract, islandUnlocked }) {
  const pressed = useRef(false);
  const used = useRef(false);
  useEffect(() => {
    const down = (event) => {
      if (event.key.toLowerCase() === "e" && !event.repeat) pressed.current = true;
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, []);
  useFrame(() => {
    if (!pressed.current) return;
    pressed.current = false;
    const player = playerRef.current;
    if (!player) return;
    const npcs = [
      { id: "elder", x: -2, z: 2 },
      ...(islandUnlocked ? [{ id: "scholar", x: 43, z: 3 }] : []),
    ];
    let nearest = null;
    let best = 3.2;
    for (const npc of npcs) {
      const distance = Math.hypot(player.position.x - npc.x, player.position.z - npc.z);
      if (distance < best) { best = distance; nearest = npc; }
    }
    if (nearest) onInteract(nearest.id);
  });
  return null;
}

function Enemy({ id, position, playerRef, attackPulse, onDefeat, healthRef, onHealthChange, respawnPositionRef, hpMax = 3, attackDamage = 1, contactDamage = 15, moveSpeed = 1.65, enemyColor = "#7c4bd1", isBoss = false, onPlayerDeath, isDead = false }) {
  const group = useRef();
  const hp = useRef(hpMax);
  const healthBar = useRef();
  const lastAttack = useRef(0);
  const lastPulse = useRef(attackPulse);
  const wander = useRef(0);
  const defeated = useRef(false);

  useFrame((state, delta) => {
    const player = playerRef.current;
    const enemy = group.current;
    if (!player || !enemy || defeated.current || isDead) return;
    const dx = player.position.x - enemy.position.x;
    const dz = player.position.z - enemy.position.z;
    const distance = Math.hypot(dx, dz);
    const dt = Math.min(delta, 0.04);

    if (distance < 8 && distance > 1.15) {
      const speed = moveSpeed;
      enemy.position.x += (dx / distance) * speed * dt;
      enemy.position.z += (dz / distance) * speed * dt;
      enemy.rotation.y = Math.atan2(dx, dz);
    } else if (distance >= 8) {
      wander.current += dt;
      enemy.position.x = position[0] + Math.sin(wander.current * 0.55) * 0.45;
      enemy.position.z = position[2] + Math.cos(wander.current * 0.55) * 0.45;
    }
    enemy.position.y = 0.78 + Math.sin(state.clock.elapsedTime * 4 + String(id).length) * 0.07;

    if (attackPulse !== lastPulse.current) {
      lastPulse.current = attackPulse;
      if (distance < 2.8) {
        hp.current -= attackDamage;
        if (hp.current <= 0) {
          defeated.current = true;
          enemy.visible = false;
          onDefeat(id);
          return;
        }
        enemy.scale.setScalar(1.16);
        if (healthBar.current) healthBar.current.scale.x = Math.max(0.001, hp.current / hpMax);
      }
    }
    enemy.scale.lerp(new THREE.Vector3(1, 1, 1), 0.16);

    if (distance < 1.35 && state.clock.elapsedTime - lastAttack.current > 1.35) {
      lastAttack.current = state.clock.elapsedTime;
      healthRef.current = Math.max(0, healthRef.current - contactDamage);
      onHealthChange(healthRef.current);
      if (healthRef.current <= 0 && onPlayerDeath) onPlayerDeath();
    }
  });

  return (
    <group ref={group} position={position}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <sphereGeometry args={[isBoss ? 1.05 : 0.58, 20, 16]} />
        <meshStandardMaterial color={enemyColor} roughness={0.65} emissive={isBoss ? enemyColor : "#000000"} emissiveIntensity={isBoss ? 0.22 : 0} />
      </mesh>
      <mesh position={[0, 0.38, 0.36]}>
        <sphereGeometry args={[0.13, 12, 12]} />
        <meshBasicMaterial color="#ff5e75" />
      </mesh>
      <mesh position={[-0.2, 0.34, 0.34]}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshBasicMaterial color="#fff1c4" />
      </mesh>
      <mesh position={[0.2, 0.34, 0.34]}>
        <sphereGeometry args={[0.07, 10, 10]} />
        <meshBasicMaterial color="#fff1c4" />
      </mesh>
      <mesh position={[0, isBoss ? 1.55 : 0.82, 0]}>
        <boxGeometry args={[isBoss ? 1.35 : 0.85, 0.1, 0.08]} />
        <meshBasicMaterial color="#351d43" />
      </mesh>
      <mesh ref={healthBar} position={[-(isBoss ? 0.28 : 0.12), isBoss ? 1.55 : 0.82, 0.05]}>
        <boxGeometry args={[(isBoss ? 0.82 : 0.52) * (hp.current / hpMax), 0.065, 0.09]} />
        <meshBasicMaterial color="#8dff83" />
      </mesh>
    </group>
  );
}

// ---------------- WORLD OBJECTS ----------------

function Ocean() {
  const water = useRef();

  useFrame((state) => {
    if (water.current) {
      water.current.position.y =
        -1.25 + Math.sin(state.clock.elapsedTime * 0.5) * 0.025;
    }
  });

  return (
    <mesh ref={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]}>
      <planeGeometry args={[300, 300, 80, 80]} />
      <meshStandardMaterial
        color="#1685b5"
        roughness={0.28}
        metalness={0.25}
      />
    </mesh>
  );
}

function Island() {
  return (
    <group>
      {/* Island underside */}
      <mesh position={[0, -0.65, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[16, 14.4, 1.6, 72]} />
        <meshStandardMaterial color="#806044" roughness={1} />
      </mesh>

      {/* Sandy shoreline */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[16.1, 16.1, 0.24, 72]} />
        <meshStandardMaterial color="#d5bb77" roughness={1} />
      </mesh>

      {/* Grass surface */}
      <mesh position={[0, 0.17, 0]} receiveShadow>
        <cylinderGeometry args={[15.85, 15.85, 0.18, 72]} />
        <meshStandardMaterial color="#78a93d" roughness={1} />
      </mesh>

      {/* Green grass variation */}
      <mesh position={[0, 0.255, 0]}>
        <cylinderGeometry args={[15.55, 15.55, 0.04, 72]} />
        <meshStandardMaterial color="#8cbd4c" roughness={1} />
      </mesh>
    </group>
  );
}

function Tree({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.22, 1.5, 8]} />
        <meshStandardMaterial color="#70472b" roughness={1} />
      </mesh>

      <mesh position={[0, 1.65, 0]} castShadow>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshStandardMaterial color="#287c3c" roughness={1} />
      </mesh>

      <mesh position={[0.35, 1.9, 0.1]} castShadow>
        <icosahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial color="#469e42" roughness={1} />
      </mesh>

      <mesh position={[-0.35, 1.85, -0.1]} castShadow>
        <icosahedronGeometry args={[0.48, 1]} />
        <meshStandardMaterial color="#5aaf4b" roughness={1} />
      </mesh>
    </group>
  );
}

function Bush({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[
            Math.sin(i * 1.25) * 0.35,
            0.25 + (i % 2) * 0.08,
            Math.cos(i * 1.25) * 0.35,
          ]}
          castShadow
        >
          <icosahedronGeometry args={[0.38, 1]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? "#3b9145" : "#62ae4d"}
            roughness={1}
          />
        </mesh>
      ))}
    </group>
  );
}

function Rock({ position, scale = 1 }) {
  return (
    <mesh
      position={position}
      scale={scale}
      rotation={[0.2, 0.4, 0.1]}
      castShadow
      receiveShadow
    >
      <dodecahedronGeometry args={[0.65, 1]} />
      <meshStandardMaterial color="#817d6c" roughness={1} />
    </mesh>
  );
}

function GrassPatch({ position, color = "#b2d957", scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[
            (i - 2) * 0.1,
            0.2,
            Math.sin(i * 2) * 0.12,
          ]}
          rotation={[0, 0, (i - 2) * 0.15]}
        >
          <coneGeometry args={[0.09, 0.55, 4]} />
          <meshStandardMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}


function CrystalCollectible({ position, playerRef, onCollect, collectibleId }) {
  const group = useRef();
  const collected = useRef(false);
  const time = useRef(0);

  useFrame((state, delta) => {
    if (collected.current || !group.current) return;

    time.current += delta;

    group.current.rotation.y += delta * 1.5;
    group.current.position.y =
      position[1] + Math.sin(time.current * 2.5) * 0.12;

    const player = playerRef.current;
    if (!player) return;

    const dx = player.position.x - position[0];
    const dz = player.position.z - position[2];
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < 1.25) {
      collected.current = true;
      if (group.current) group.current.visible = false;
      onCollect(collectibleId);
    }
  });

  return (
    <group ref={group} position={position}>
      <mesh castShadow>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial
          color="#8af5ff"
          emissive="#29d7f5"
          emissiveIntensity={2}
          metalness={0.3}
          roughness={0.15}
        />
      </mesh>

      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.62, 0.025, 8, 32]} />
        <meshBasicMaterial color="#7af6ff" />
      </mesh>

      <pointLight
        color="#29d7f5"
        intensity={1.2}
        distance={3}
      />
    </group>
  );
}

function StonePath({ start, end, width = 1.8 }) {
  const dx = end[0] - start[0];
  const dz = end[2] - start[2];
  const length = Math.sqrt(dx * dx + dz * dz);
  const angle = Math.atan2(dx, dz);
  return (
    <group position={[(start[0] + end[0]) / 2, 0.285, (start[2] + end[2]) / 2]} rotation={[0, angle, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[width, 0.09, length]} />
        <meshStandardMaterial color="#b9a078" roughness={1} />
      </mesh>
      {Array.from({ length: Math.max(3, Math.floor(length * 1.2)) }).map((_, i) => (
        <mesh key={i} position={[(Math.sin(i * 2.4) * width * 0.28), 0.055, -length / 2 + (i + 0.5) * length / Math.max(3, Math.floor(length * 1.2))]} receiveShadow>
          <boxGeometry args={[width * (0.35 + (i % 3) * 0.12), 0.025, 0.22]} />
          <meshStandardMaterial color={i % 2 ? "#8f8065" : "#d0b58a"} roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function AncientRuins({ position = [-5, 0.28, -5] }) {
  return (
    <group position={position}>
      <mesh position={[-1.1, 1.15, 0]} castShadow><boxGeometry args={[0.42, 2.3, 0.5]} /><meshStandardMaterial color="#9a927d" /></mesh>
      <mesh position={[1.1, 1.15, 0]} castShadow><boxGeometry args={[0.42, 2.3, 0.5]} /><meshStandardMaterial color="#9a927d" /></mesh>
      <mesh position={[0, 2.25, 0]} castShadow><boxGeometry args={[2.65, 0.38, 0.65]} /><meshStandardMaterial color="#b4a58a" /></mesh>
      <mesh position={[0, 0.28, 0.15]}><boxGeometry args={[3.2, 0.12, 2.1]} /><meshStandardMaterial color="#766d5b" /></mesh>
      <pointLight position={[0, 2.5, 0.7]} color="#ffd98a" intensity={0.7} distance={5} />
    </group>
  );
}

function Watchtower({ position = [7, 0.28, -6] }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.72, 0.9, 2.8, 8]} /><meshStandardMaterial color="#80664b" /></mesh>
      <mesh position={[0, 2.95, 0]} castShadow><cylinderGeometry args={[1.15, 0.8, 0.35, 8]} /><meshStandardMaterial color="#4d493b" /></mesh>
      <mesh position={[0, 3.35, 0]} castShadow><coneGeometry args={[1.05, 0.9, 8]} /><meshStandardMaterial color="#8e4f32" /></mesh>
      <mesh position={[0, 2.3, 0.76]}><boxGeometry args={[0.35, 0.6, 0.08]} /><meshStandardMaterial color="#302d28" /></mesh>
    </group>
  );
}

function Cave({ position = [-7, 0.28, 5] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.85, 0]} castShadow><sphereGeometry args={[1.55, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6e716b" roughness={1} /></mesh>
      <mesh position={[0, 0.48, 0.92]}><circleGeometry args={[0.78, 24]} /><meshBasicMaterial color="#172b32" side={THREE.DoubleSide} /></mesh>
      <pointLight position={[0, 0.8, 0.4]} color="#70eaff" intensity={1.2} distance={4} />
    </group>
  );
}

function Checkpoint({ position, label, playerRef, onActivate, active }) {
  const triggered = useRef(false);
  const ring = useRef();
  useFrame((state, delta) => {
    if (ring.current) ring.current.rotation.y += delta * 0.8;
    const player = playerRef.current;
    if (!player || triggered.current) return;
    const dx = player.position.x - position[0];
    const dz = player.position.z - position[2];
    if (Math.hypot(dx, dz) < 2) {
      triggered.current = true;
      onActivate({ x: position[0], y: 0.78, z: position[2], label });
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.18, 0]}><cylinderGeometry args={[0.8, 1, 0.3, 24]} /><meshStandardMaterial color={active ? "#b5e86b" : "#647d80"} metalness={0.35} /></mesh>
      <mesh position={[0, 1.25, 0]}><cylinderGeometry args={[0.12, 0.12, 2.1, 12]} /><meshStandardMaterial color="#d4d8c0" metalness={0.5} /></mesh>
      <mesh ref={ring} position={[0, 1.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.65, 0.07, 8, 32]} /><meshStandardMaterial color={active ? "#caff70" : "#62dff0"} emissive={active ? "#8adf3b" : "#20b9e8"} emissiveIntensity={1.5} />
      </mesh>
      <pointLight position={[0, 1.3, 0]} color={active ? "#caff70" : "#62dff0"} intensity={1.5} distance={5} />
    </group>
  );
}

function SecondIsland({ visible, center = 43, theme = "ancient" }) {
  if (!visible) return null;
  const grass = theme === "mystic" ? "#4e8f9a" : theme === "ember" ? "#9a654b" : "#4f9b72";
  const topGrass = theme === "mystic" ? "#70bdc0" : theme === "ember" ? "#c58b5b" : "#6bbf85";
  return (
    <group position={[center, 0, 0]}>
      <mesh position={[0, -0.65, 0]} castShadow receiveShadow><cylinderGeometry args={[16, 14.4, 1.6, 72]} /><meshStandardMaterial color="#665b4e" /></mesh>
      <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[16.1, 16.1, 0.24, 72]} /><meshStandardMaterial color="#d2b779" /></mesh>
      <mesh position={[0, 0.17, 0]} receiveShadow><cylinderGeometry args={[15.85, 15.85, 0.18, 72]} /><meshStandardMaterial color={grass} /></mesh>
      <mesh position={[0, 0.255, 0]}><cylinderGeometry args={[15.55, 15.55, 0.04, 72]} /><meshStandardMaterial color={topGrass} /></mesh>
      <Tree position={[-9, 0.28, -7]} scale={1.35} />
      <Tree position={[8, 0.28, -7]} scale={1.25} />
      <Tree position={[9, 0.28, 7]} scale={1.3} />
      <Tree position={[-9, 0.28, 7]} scale={1.1} />
      <Tree position={[0, 0.28, 10]} scale={1.15} />
      <Rock position={[-5, 0.35, 2]} scale={1.3} />
      <Rock position={[5, 0.35, 5]} scale={1.1} />
      <Bush position={[3, 0.28, 3]} scale={1.3} />
      <Bush position={[-4, 0.28, -8]} scale={1.2} />
      <AncientRuins position={[0, 0.28, -5]} />
      <Watchtower position={[8, 0.28, 0]} />
      <Cave position={[-9, 0.28, 1]} />
      <Sparkles count={90} scale={[28, 5, 28]} position={[0, 2.5, 0]} size={1.8} speed={0.25} color={topGrass} />
    </group>
  );
}

function WorldObjects() {
  return (
    <>
      <Tree position={[-7, 0.28, -5]} scale={1.2} />
      <Tree position={[7, 0.28, -5]} scale={1.15} />
      <Tree position={[-8, 0.28, 4]} scale={0.9} />
      <Tree position={[8, 0.28, 5]} scale={1.1} />
      <Tree position={[2, 0.28, -8]} scale={0.85} />
      <Tree position={[-12, 0.28, -7]} scale={1.05} />
      <Tree position={[12, 0.28, -8]} scale={0.95} />
      <Tree position={[11, 0.28, 10]} scale={1.1} />
      <Tree position={[-11, 0.28, 10]} scale={1.0} />

      <Bush position={[-4, 0.28, -4]} scale={1.3} />
      <Bush position={[4, 0.28, 3]} scale={1.2} />
      <Bush position={[-8, 0.28, 0]} />
      <Bush position={[8, 0.28, -1]} />
      <Bush position={[12, 0.28, 3]} scale={1.15} />
      <Bush position={[-12, 0.28, -2]} scale={1.1} />

      <Rock position={[-5, 0.35, 1]} scale={1.2} />
      <Rock position={[5, 0.35, -3]} />
      <Rock position={[2, 0.35, 7]} scale={1.3} />
      <Rock position={[-9, 0.35, -2]} />

      <GrassPatch position={[-2, 0.3, 4]} />
      <GrassPatch position={[3, 0.3, -5]} />
      <GrassPatch position={[6, 0.3, 6]} />
      <GrassPatch position={[-7, 0.3, 6]} color="#c3d86a" />

      <Sparkles
        count={70}
        scale={[25, 5, 25]}
        position={[0, 3, 0]}
        size={1.5}
        speed={0.2}
        color="#eaffc2"
      />
    </>
  );
}

// ---------------- PLAYER ----------------

function Player({ playerRef, cameraYawRef, unlockedIslands, respawnPositionRef, onAttack, isDead, respawnToken }) {
  const keys = useRef({});
  const velocity = useRef(new THREE.Vector3());
  const verticalVelocity = useRef(0);
  const grounded = useRef(true);
  const animatedBody = useRef();
  const leftArm = useRef();
  const rightArm = useRef();
  const leftLeg = useRef();
  const rightLeg = useRef();
  const swordRef = useRef();
  const slashRef = useRef();
  const attackTimer = useRef(0);

  useEffect(() => {
    if (respawnToken > 0 && playerRef.current) {
      const checkpoint = respawnPositionRef.current || { x: 0, y: 0.78, z: 0 };
      playerRef.current.position.set(checkpoint.x, checkpoint.y, checkpoint.z);
      velocity.current.set(0, 0, 0);
      verticalVelocity.current = 0;
    }
  }, [respawnToken, playerRef, respawnPositionRef]);

  useEffect(() => {
    const handleDown = (event) => {
      const key = event.key.toLowerCase();
      keys.current[key] = true;

      if (
        key === " " ||
        key.startsWith("arrow")
      ) {
        event.preventDefault();
      }
    };

    const handleUp = (event) => {
      keys.current[event.key.toLowerCase()] = false;
    };

    window.addEventListener("keydown", handleDown);
    window.addEventListener("keyup", handleUp);

    return () => {
      window.removeEventListener("keydown", handleDown);
      window.removeEventListener("keyup", handleUp);
    };
  }, []);

  useFrame((state, delta) => {
    const player = playerRef.current;
    if (!player || isDead) return;

    const dt = Math.min(delta, 0.04);
    const k = keys.current;
    if (k.j && !keys.current._jWasDown) {
      onAttack();
      attackTimer.current = 0.38;
    }
    keys.current._jWasDown = !!k.j;
    attackTimer.current = Math.max(0, attackTimer.current - dt);

    let inputX = 0;
    let inputZ = 0;

    if (k.w || k.arrowup) inputZ += 1;
    if (k.s || k.arrowdown) inputZ -= 1;
    if (k.a || k.arrowleft) inputX -= 1;
    if (k.d || k.arrowright) inputX += 1;

    const inputLength = Math.sqrt(inputX * inputX + inputZ * inputZ);

    if (inputLength > 0) {
      inputX /= inputLength;
      inputZ /= inputLength;
    }

    // Camera-relative movement
    const yaw = cameraYawRef.current;

    const targetX =
      inputX * Math.cos(yaw) - inputZ * Math.sin(yaw);

    const targetZ =
      -inputX * Math.sin(yaw) - inputZ * Math.cos(yaw);

    const isRunning = keys.current["shift"];

const movementSpeed = isRunning ? 8 : 5;

const targetVelocity = new THREE.Vector3(
  targetX * movementSpeed,
  0,
  targetZ * movementSpeed
);

    // Smooth acceleration and deceleration
    const acceleration = inputLength > 0 ? 13 : 9;

    velocity.current.x = THREE.MathUtils.damp(
      velocity.current.x,
      targetVelocity.x,
      acceleration,
      dt
    );

    velocity.current.z = THREE.MathUtils.damp(
      velocity.current.z,
      targetVelocity.z,
      acceleration,
      dt
    );

    player.position.x += velocity.current.x * dt;
    player.position.z += velocity.current.z * dt;

    // Four larger islands connected by unlockable bridges.
    const px = player.position.x;
    const pz = player.position.z;
    const centers = [0, 43, 86, 129];
    let allowed = Math.hypot(px, pz) <= 14.65;
    for (let i = 1; i < unlockedIslands; i++) {
      if (Math.hypot(px - centers[i], pz) <= 14.65) allowed = true;
    }
    for (let i = 0; i < unlockedIslands - 1; i++) {
      const left = centers[i] + 14.0;
      const right = centers[i + 1] - 14.0;
      if (px >= left && px <= right && Math.abs(pz) <= 2.65) allowed = true;
    }
    if (!allowed) {
      player.position.x -= velocity.current.x * dt;
      player.position.z -= velocity.current.z * dt;
      velocity.current.x = 0;
      velocity.current.z = 0;
    }

    // F returns the player to the latest activated checkpoint
    if (k.f && !keys.current._fWasDown && respawnPositionRef.current) {
      player.position.set(
        respawnPositionRef.current.x,
        respawnPositionRef.current.y,
        respawnPositionRef.current.z
      );
      velocity.current.set(0, 0, 0);
      verticalVelocity.current = 0;
    }
    keys.current._fWasDown = !!k.f;

    // Face the direction of movement
    if (inputLength > 0.05) {
      const facing = Math.atan2(
        velocity.current.x,
        velocity.current.z
      );

      player.rotation.y = THREE.MathUtils.damp(
        player.rotation.y,
        facing,
        10,
        dt
      );
    }

    // Jump
    if ((k[" "] || k.space) && grounded.current) {
      verticalVelocity.current = 7.2;
      grounded.current = false;
    }

    verticalVelocity.current -= 19 * dt;
    player.position.y += verticalVelocity.current * dt;

    if (player.position.y <= 0.78) {
      player.position.y = 0.78;
      verticalVelocity.current = 0;
      grounded.current = true;
    }

    // Cinematic sword draw-and-slash animation with a luminous swing trail.
    if (swordRef.current) {
      if (attackTimer.current > 0) {
        const progress = 1 - attackTimer.current / 0.38;
        const arc = Math.sin(progress * Math.PI);
        swordRef.current.position.set(0.48 + arc * 0.12, 0.1, 0.24);
        swordRef.current.rotation.set(-0.25 + arc * 0.5, 0.15, -1.65 + arc * 2.25);
      } else {
        swordRef.current.position.set(0.23, 0.45, -0.36);
        swordRef.current.rotation.set(0, 0, -0.35);
      }
    }
    if (slashRef.current) {
      slashRef.current.visible = attackTimer.current > 0.08;
      if (slashRef.current.visible) {
        const progress = 1 - attackTimer.current / 0.38;
        slashRef.current.rotation.y = -1.2 + progress * 2.4;
        slashRef.current.scale.setScalar(0.75 + Math.sin(progress * Math.PI) * 0.65);
      }
    }

    // Subtle movement animation
    const moving = inputLength > 0.05;
    const running = k.shift && moving;
const animationSpeed = running ? 15 : 9;
const swingAmount = running ? 0.75 : 0.45;

const swing = moving
  ? Math.sin(state.clock.elapsedTime * animationSpeed) * swingAmount
  : 0;

if (leftLeg.current) {
  leftLeg.current.rotation.x = THREE.MathUtils.damp(
    leftLeg.current.rotation.x,
    grounded.current ? swing : 0,
    12,
    dt
  );
}

if (rightLeg.current) {
  rightLeg.current.rotation.x = THREE.MathUtils.damp(
    rightLeg.current.rotation.x,
    grounded.current ? -swing : 0,
    12,
    dt
  );
}

if (leftArm.current) {
  leftArm.current.rotation.x = THREE.MathUtils.damp(
    leftArm.current.rotation.x,
    grounded.current ? -swing * 0.8 : 0,
    12,
    dt
  );
}

if (rightArm.current) {
  rightArm.current.rotation.x = THREE.MathUtils.damp(
    rightArm.current.rotation.x,
    grounded.current ? swing * 0.8 : 0,
    12,
    dt
  );
}

    if (animatedBody.current) {
      const t = state.clock.elapsedTime;

      animatedBody.current.position.y = moving && grounded.current
        ? Math.abs(Math.sin(t * 9)) * 0.08
        : THREE.MathUtils.damp(
            animatedBody.current.position.y,
            0,
            8,
            dt
          );

      animatedBody.current.rotation.z = moving
        ? Math.sin(t * 8) * 0.035
        : THREE.MathUtils.damp(
            animatedBody.current.rotation.z,
            0,
            8,
            dt
          );
    }
  });

  return (
    <group ref={playerRef} position={[0, 0.78, 0]}>
      <group ref={animatedBody}>
        {/* Backpack */}
        <mesh position={[0, 0.08, -0.32]} castShadow>
          <boxGeometry args={[0.48, 0.65, 0.3]} />
          <meshStandardMaterial color="#9c522d" roughness={0.8} />
        </mesh>

        <mesh position={[0, 0.08, -0.49]}>
          <boxGeometry args={[0.28, 0.35, 0.08]} />
          <meshStandardMaterial color="#d69a48" />
        </mesh>

        {/* Detailed sword: glowing blade, crossguard, grip and pommel */}
        <group ref={swordRef} position={[0.23, 0.45, -0.36]} rotation={[0, 0, -0.35]}>
          <mesh position={[0, 0.48, 0]} castShadow>
            <boxGeometry args={[0.105, 1.18, 0.055]} />
            <meshStandardMaterial color="#d9f7ff" metalness={0.9} roughness={0.12} emissive="#51dfff" emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[0, 1.12, 0]} rotation={[0, 0, Math.PI / 4]}>
            <coneGeometry args={[0.085, 0.25, 4]} />
            <meshStandardMaterial color="#eafcff" metalness={0.85} roughness={0.15} emissive="#51dfff" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0, -0.16, 0]}>
            <boxGeometry args={[0.42, 0.095, 0.12]} />
            <meshStandardMaterial color="#d5a84e" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.43, 0]}>
            <cylinderGeometry args={[0.065, 0.075, 0.48, 10]} />
            <meshStandardMaterial color="#70452e" roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.7, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial color="#f1cb70" metalness={0.65} />
          </mesh>
          <pointLight position={[0, 0.55, 0.1]} color="#55eaff" intensity={0.8} distance={2.5} />
        </group>
        <mesh ref={slashRef} position={[0, 0.9, 0.15]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <torusGeometry args={[1.0, 0.035, 8, 48, Math.PI * 1.25]} />
          <meshBasicMaterial color="#8af5ff" transparent opacity={0.8} />
        </mesh>

        {/* Body */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <capsuleGeometry args={[0.32, 0.58, 6, 12]} />
          <meshStandardMaterial color="#2475a8" roughness={0.75} />
        </mesh>

        {/* Head */}
        <mesh position={[0, 0.72, 0.02]} castShadow>
          <sphereGeometry args={[0.32, 24, 24]} />
          <meshStandardMaterial color="#e9b58c" roughness={0.8} />
        </mesh>

        {/* Hair */}
        <mesh position={[0, 0.91, -0.015]} castShadow>
          <sphereGeometry
            args={[0.33, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.52]}
          />
          <meshStandardMaterial color="#53382c" roughness={1} />
        </mesh>

        {/* Arms */}
<mesh
  ref={leftArm}
  position={[-0.39, 0.06, 0]}
  rotation={[0, 0, -0.15]}
>
  <capsuleGeometry args={[0.105, 0.4, 4, 8]} />
  <meshStandardMaterial color="#2475a8" />
</mesh>

<mesh
  ref={rightArm}
  position={[0.39, 0.06, 0]}
  rotation={[0, 0, 0.15]}
>
  <capsuleGeometry args={[0.105, 0.4, 4, 8]} />
  <meshStandardMaterial color="#2475a8" />
</mesh>

{/* Legs */}
<mesh ref={leftLeg} position={[-0.16, -0.42, 0]}>
  <capsuleGeometry args={[0.12, 0.35, 4, 8]} />
  <meshStandardMaterial color="#263746" />
</mesh>

<mesh ref={rightLeg} position={[0.16, -0.42, 0]}>
  <capsuleGeometry args={[0.12, 0.35, 4, 8]} />
  <meshStandardMaterial color="#263746" />
</mesh>

        {/* Boots */}
        <mesh position={[-0.16, -0.65, 0.08]}>
          <boxGeometry args={[0.26, 0.16, 0.38]} />
          <meshStandardMaterial color="#67412b" />
        </mesh>

        <mesh position={[0.16, -0.65, 0.08]}>
          <boxGeometry args={[0.26, 0.16, 0.38]} />
          <meshStandardMaterial color="#67412b" />
        </mesh>
      </group>
    </group>
  );
}

// ---------------- CAMERA ----------------

function OrbitCamera({ playerRef, cameraYawRef }) {
  const { camera, gl } = useThree();

  const pitchRef = useRef(0.35);
  const distanceRef = useRef(10);
  const dragging = useRef(false);
  const previous = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const element = gl.domElement;

    const pointerDown = (event) => {
      if (event.button !== 0) return;

      dragging.current = true;
      previous.current = {
        x: event.clientX,
        y: event.clientY,
      };
    };

    const pointerMove = (event) => {
      if (!dragging.current) return;

      const dx = event.clientX - previous.current.x;
      const dy = event.clientY - previous.current.y;

      cameraYawRef.current -= dx * 0.006;

      pitchRef.current = THREE.MathUtils.clamp(
        pitchRef.current + dy * 0.004,
        0.12,
        1.05
      );

      previous.current = {
        x: event.clientX,
        y: event.clientY,
      };
    };

    const pointerUp = () => {
      dragging.current = false;
    };

    const wheel = (event) => {
      event.preventDefault();

      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + event.deltaY * 0.008,
        5,
        18
      );
    };

    const resetCamera = (event) => {
      if (event.key.toLowerCase() === "r") {
        cameraYawRef.current = 0;
        pitchRef.current = 0.35;
        distanceRef.current = 10;
      }
    };

    element.addEventListener("pointerdown", pointerDown);
    window.addEventListener("pointermove", pointerMove);
    window.addEventListener("pointerup", pointerUp);
    element.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", resetCamera);

    return () => {
      element.removeEventListener("pointerdown", pointerDown);
      window.removeEventListener("pointermove", pointerMove);
      window.removeEventListener("pointerup", pointerUp);
      element.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", resetCamera);
    };
  }, [gl, cameraYawRef]);

  useFrame((_, delta) => {
    const player = playerRef.current;
    if (!player) return;

    const yaw = cameraYawRef.current;
    const pitch = pitchRef.current;
    const distance = distanceRef.current;

    const horizontal = Math.cos(pitch) * distance;

    const target = new THREE.Vector3(
      player.position.x + Math.sin(yaw) * horizontal,
      player.position.y + 1.5 + Math.sin(pitch) * distance,
      player.position.z + Math.cos(yaw) * horizontal
    );

    camera.position.lerp(
      target,
      1 - Math.pow(0.001, delta)
    );

    camera.lookAt(
      player.position.x,
      player.position.y + 1.1,
      player.position.z
    );
  });

  return null;
}

// ---------------- COMPLETE WORLD ----------------


function World({ onCollect, crystalIds, unlockedIslands, onCheckpoint, onQuestInteract, onAttack, activeCheckpoint, respawnPositionRef, attackPulse, onEnemyDefeat, healthRef, onHealthChange, enemyResetToken, weaponLevel, armorLevel, isDead, onPlayerDeath, respawnToken }) {
  const playerRef = useRef();
  const cameraYawRef = useRef(0);
  const crystalPositions = [
    ...[[-7, 1.1, -9], [8, 1.1, -8], [-10, 1.1, 5], [10, 1.1, 7], [-2, 1.1, 12], [3, 1.1, -12], [-12, 1.1, -1], [12, 1.1, -2], [-5, 1.1, 4], [5, 1.1, 3]].map((p, i) => ({ id: `green-${i}`, position: p, island: 0 })),
    ...[[-9, -8], [8, -9], [-11, 5], [10, 8], [-2, 12], [3, -12], [-12, -1], [12, -2]].map((p, i) => ({ id: `ancient-${i}`, position: [43 + p[0], 1.1, p[1]], island: 1 })),
    ...[[-9, -8], [8, -9], [-11, 5], [10, 8], [-2, 12], [3, -12], [-12, -1], [12, -2]].map((p, i) => ({ id: `mystic-${i}`, position: [86 + p[0], 1.1, p[1]], island: 2 })),
    ...[[-9, -8], [8, -9], [-11, 5], [10, 8], [-2, 12], [3, -12], [-12, -1], [12, -2]].map((p, i) => ({ id: `ember-${i}`, position: [129 + p[0], 1.1, p[1]], island: 3 })),
  ];

  const activateCheckpoint = (checkpoint) => {
    respawnPositionRef.current = checkpoint;
    onCheckpoint(checkpoint);
  };

  return (
    <>
      <color attach="background" args={["#9bd8f1"]} />
      <fog attach="fog" args={["#a7dcef", 45, 270]} />
      <ambientLight intensity={0.75} color="#d9efff" />
      <hemisphereLight skyColor="#d8f3ff" groundColor="#657c43" intensity={1.1} />
      <directionalLight position={[-12, 18, 10]} intensity={2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-155} shadow-camera-right={155} shadow-camera-top={35} shadow-camera-bottom={-35} />
      <pointLight position={[0, 7, 0]} intensity={0.5} color="#fff2c7" />

      <Ocean />
      <Island />
      <WorldObjects />

      {/* Stone paths guide exploration between landmarks */}
      <StonePath start={[0, 0, 0]} end={[-4.5, 0, -4.5]} width={1.65} />
      <StonePath start={[0, 0, 0]} end={[5.5, 0, -4.5]} width={1.65} />
      <StonePath start={[0, 0, 0]} end={[-6, 0, 5]} width={1.55} />
      <StonePath start={[0, 0, 0]} end={[0, 0, -8]} width={1.7} />
      <AncientRuins position={[-4.5, 0.28, -4.5]} />
      <Watchtower position={[6.8, 0.28, -5.8]} />
      <Cave position={[-7, 0.28, 5]} />

      {/* Checkpoints */}
      <Checkpoint key={`green-checkpoint-${enemyResetToken}`} position={[0, 0.28, -12]} label="Green Island checkpoint" playerRef={playerRef} onActivate={activateCheckpoint} active={activeCheckpoint?.label === "Green Island checkpoint"} />
      {unlockedIslands >= 2 && <Checkpoint key={`ancient-checkpoint-${enemyResetToken}`} position={[43, 0.28, -12]} label="Ancient Island checkpoint" playerRef={playerRef} onActivate={activateCheckpoint} active={activeCheckpoint?.label === "Ancient Island checkpoint"} />}
      {unlockedIslands >= 3 && <Checkpoint key={`mystic-checkpoint-${enemyResetToken}`} position={[86, 0.28, -12]} label="Mystic Island checkpoint" playerRef={playerRef} onActivate={activateCheckpoint} active={activeCheckpoint?.label === "Mystic Island checkpoint"} />}
      {unlockedIslands >= 4 && <Checkpoint key={`ember-checkpoint-${enemyResetToken}`} position={[129, 0.28, -12]} label="Ember Island checkpoint" playerRef={playerRef} onActivate={activateCheckpoint} active={activeCheckpoint?.label === "Ember Island checkpoint"} />}

      {/* Every completed island reveals the next bridge and landmass. */}
      {Array.from({ length: Math.max(0, unlockedIslands - 1) }).map((_, bridgeIndex) => {
        const from = [0, 43, 86, 129][bridgeIndex];
        const to = [0, 43, 86, 129][bridgeIndex + 1];
        const start = from + 14.0;
        const end = to - 14.0;
        const length = end - start;
        return <group key={`bridge-${bridgeIndex}`}>
          <mesh position={[(start + end) / 2, -0.02, 0]} receiveShadow><boxGeometry args={[length + 0.5, 0.24, 5.0]} /><meshStandardMaterial color="#a99470" roughness={1} /></mesh>
          {Array.from({ length: Math.floor(length) }).map((__, i) => <mesh key={i} position={[start + i + 0.5, 0.13, Math.sin(i * 0.8) * 0.16]}><boxGeometry args={[0.86, 0.08, 4.5]} /><meshStandardMaterial color={i % 2 ? "#9a896b" : "#c2ad83"} /></mesh>)}
        </group>;
      })}
      <SecondIsland visible={unlockedIslands >= 2} center={43} theme="ancient" />
      <SecondIsland visible={unlockedIslands >= 3} center={86} theme="mystic" />
      <SecondIsland visible={unlockedIslands >= 4} center={129} theme="ember" />

      {crystalPositions.filter((crystal) => crystal.island < unlockedIslands && !crystalIds.includes(crystal.id)).map((crystal) => (
        <CrystalCollectible key={crystal.id} collectibleId={crystal.id} position={crystal.position} playerRef={playerRef} onCollect={onCollect} />
      ))}

      {/* Quest-givers and hostile creatures */}
      <QuestNPC position={[-2, 0.28, 2]} color="#d6a65c" />
      {unlockedIslands >= 2 && <QuestNPC position={[43, 0.28, 3]} color="#6aa9c8" />}
      {unlockedIslands >= 3 && <QuestNPC position={[86, 0.28, 3]} color="#9c83d7" />}
      {unlockedIslands >= 4 && <QuestNPC position={[129, 0.28, 3]} color="#d77d52" />}
      <QuestInteraction playerRef={playerRef} onInteract={onQuestInteract} islandUnlocked={unlockedIslands >= 2} />
      {[
        { id: "green-0", pos: [-8, 0.78, -2], hp: 3, damage: 12, speed: 1.7, color: "#7c4bd1" },
        { id: "green-1", pos: [5, 0.78, 4], hp: 3, damage: 12, speed: 1.7, color: "#7c4bd1" },
        { id: "green-2", pos: [1, 0.78, -10], hp: 4, damage: 14, speed: 1.8, color: "#8c58d8" },
        ...(unlockedIslands >= 2 ? [{ id: "ancient-guard", pos: [43, 0.78, -3], hp: 14, damage: 23, speed: 2.05, color: "#e34e73", boss: true }] : []),
        ...(unlockedIslands >= 3 ? [{ id: "mystic-guard", pos: [86, 0.78, -3], hp: 18, damage: 26, speed: 2.2, color: "#48a9c9", boss: true }] : []),
        ...(unlockedIslands >= 4 ? [{ id: "ember-guard", pos: [129, 0.78, -3], hp: 22, damage: 30, speed: 2.35, color: "#e06b38", boss: true }] : []),
      ].map((enemy) => <Enemy key={`${enemy.id}-${enemyResetToken}`} id={enemy.id} position={enemy.pos} playerRef={playerRef} attackPulse={attackPulse} onDefeat={onEnemyDefeat} healthRef={healthRef} onHealthChange={onHealthChange} respawnPositionRef={respawnPositionRef} hpMax={enemy.hp} attackDamage={weaponLevel} contactDamage={Math.max(6, enemy.damage - (armorLevel * 4))} moveSpeed={enemy.speed} enemyColor={enemy.color} isBoss={!!enemy.boss} onPlayerDeath={onPlayerDeath} isDead={isDead} />)}

      <Stars radius={100} depth={40} count={400} factor={2} fade speed={0.15} />
      <Player playerRef={playerRef} cameraYawRef={cameraYawRef} unlockedIslands={unlockedIslands} respawnPositionRef={respawnPositionRef} onAttack={onAttack} isDead={isDead} respawnToken={respawnToken} />
      <OrbitCamera playerRef={playerRef} cameraYawRef={cameraYawRef} />
    </>
  );
}


// ---------------- GAME UI ----------------


export default function Game({ onExit }) {
  const [crystalIds, setCrystalIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("codequest-crystals") || "[]");
      return saved.map((id) => typeof id === "number" ? `green-${id}` : id).filter((id) => typeof id === "string");
    } catch { return []; }
  });
  const [health, setHealth] = useState(100);
  const healthRef = useRef(100);
  const [isDead, setIsDead] = useState(false);
  const deadLockRef = useRef(false);
  const [respawnToken, setRespawnToken] = useState(0);
  const [deathCount, setDeathCount] = useState(0);
  const [savedGear] = useState(() => { try { return JSON.parse(localStorage.getItem("codequest-gear") || "{}"); } catch { return {}; } });
  const [inventory, setInventory] = useState(savedGear.inventory || { potions: 2, coins: 0 });
  const [weaponLevel, setWeaponLevel] = useState(savedGear.weaponLevel || 1);
  const [armorLevel, setArmorLevel] = useState(savedGear.armorLevel || 0);
  const [showInventory, setShowInventory] = useState(false);
  const [showQuestLog, setShowQuestLog] = useState(false);
  const [attackPulse, setAttackPulse] = useState(0);
  const [enemyResetToken, setEnemyResetToken] = useState(0);
  const [defeatedEnemies, setDefeatedEnemies] = useState([]);
  const [questStarted, setQuestStarted] = useState(false);
  const [questCompleted, setQuestCompleted] = useState(false);
  const [xp, setXp] = useState(() => Number(localStorage.getItem("codequest-xp") || 0));
  const [dialogue, setDialogue] = useState("Find the village guide and press E to speak.");
  const [activeCheckpoint, setActiveCheckpoint] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("codequest-checkpoint") || "null");
      return saved && saved.x === 31 ? { ...saved, x: 43, label: "Ancient Island checkpoint" } : saved;
    } catch { return null; }
  });
  const respawnPositionRef = useRef(activeCheckpoint || { x: 0, y: 0.78, z: 0, label: "Starting point" });
  const crystalCount = crystalIds.length;
  const islandCrystalCounts = [
    crystalIds.filter((id) => id.startsWith("green-")).length,
    crystalIds.filter((id) => id.startsWith("ancient-")).length,
    crystalIds.filter((id) => id.startsWith("mystic-")).length,
    crystalIds.filter((id) => id.startsWith("ember-")).length,
  ];
  const unlockedIslands = islandCrystalCounts[0] >= 10 ? islandCrystalCounts[1] >= 8 ? islandCrystalCounts[2] >= 8 ? 4 : 3 : 2 : 1;
  const islandNames = ["Green Island", "Ancient Island", "Mystic Island", "Ember Island"];
  const activeIslandName = islandNames[unlockedIslands - 1];
  const missionComplete = unlockedIslands === 4 && islandCrystalCounts[3] >= 8;
  const level = Math.floor(xp / 100) + 1;
  const xpInLevel = xp % 100;

  useEffect(() => { localStorage.setItem("codequest-xp", String(xp)); }, [xp]);
  useEffect(() => { localStorage.setItem("codequest-gear", JSON.stringify({ weaponLevel, armorLevel, inventory })); }, [weaponLevel, armorLevel, inventory]);

  const handleEnemyDefeat = (id) => {
    if (defeatedEnemies.includes(id)) return;
    setDefeatedEnemies((previous) => previous.includes(id) ? previous : [...previous, id]);
    const boss = String(id).includes("guard");
    setXp((previous) => previous + (boss ? 150 : 25));
    setInventory((previous) => ({
      potions: previous.potions + (boss || (defeatedEnemies.length + 1) % 2 === 0 ? 1 : 0),
      coins: previous.coins + (boss ? 100 : 15),
    }));
  };

  const handleInteract = (id) => {
    if (id === "elder") {
      if (!questStarted) {
        setQuestStarted(true);
        setDialogue("Village Guide: Slimes are threatening the island. Defeat 3 of them. Press J to swing your sword.");
      } else if (!questCompleted && defeatedEnemies.filter((enemyId) => String(enemyId).startsWith("green-")).length >= 3) {
        setQuestCompleted(true);
        setXp((previous) => previous + 100);
        setDialogue("Village Guide: You protected the island! Here is your 100 XP reward.");
      } else if (questCompleted) {
        setDialogue("Village Guide: The island is safe. Explore the Ancient Island next!");
      } else {
        setDialogue(`Village Guide: Keep going. Slimes defeated: ${defeatedEnemies.filter((enemyId) => String(enemyId).startsWith("green-")).length}/3.`);
      }
    } else {
      setDialogue("Island Scholar: The Ancient Island holds old knowledge. Defeat its guardian and keep exploring.");
    }
  };

  const handlePlayerDeath = () => {
    if (deadLockRef.current) return;
    deadLockRef.current = true;
    setIsDead(true);
    setDeathCount((value) => value + 1);
    setDialogue("You were defeated. Respawn at your latest checkpoint. Your adventure is not over.");
  };

  const respawnPlayer = () => {
    healthRef.current = 100;
    setHealth(100);
    deadLockRef.current = false;
    setIsDead(false);
    setRespawnToken((value) => value + 1);
    setEnemyResetToken((value) => value + 1);
  };

  const drinkPotion = () => {
    if (inventory.potions <= 0 || health >= 100 || isDead) return;
    const next = Math.min(100, health + 40);
    healthRef.current = next;
    setHealth(next);
    setInventory((previous) => ({ ...previous, potions: previous.potions - 1 }));
  };

  const upgradeWeapon = () => {
    if (weaponLevel >= 3 || inventory.coins < weaponLevel * 50) return;
    const cost = weaponLevel * 50;
    setInventory((previous) => ({ ...previous, coins: previous.coins - cost }));
    setWeaponLevel((value) => value + 1);
  };

  const upgradeArmor = () => {
    if (armorLevel >= 3 || inventory.coins < (armorLevel + 1) * 40) return;
    const cost = (armorLevel + 1) * 40;
    setInventory((previous) => ({ ...previous, coins: previous.coins - cost }));
    setArmorLevel((value) => value + 1);
  };

  const handleHealthChange = (value) => {
    healthRef.current = value;
    setHealth(value);
  };

  useEffect(() => {
    localStorage.setItem("codequest-crystals", JSON.stringify(crystalIds));
  }, [crystalIds]);

  useEffect(() => {
    if (activeCheckpoint) localStorage.setItem("codequest-checkpoint", JSON.stringify(activeCheckpoint));
  }, [activeCheckpoint]);

  const handleCollect = (id) => {
    if (crystalIds.includes(id)) return;
    setCrystalIds((previous) => previous.includes(id) ? previous : [...previous, id]);
    setXp((current) => current + 10);
  };

  const handleCheckpoint = (checkpoint) => {
    setActiveCheckpoint(checkpoint);
  };

  const resetProgress = () => {
    if (!window.confirm("Reset all CODEQUEST progress and collected crystals?")) return;
    localStorage.removeItem("codequest-crystals");
    localStorage.removeItem("codequest-checkpoint");
    setCrystalIds([]);
    setActiveCheckpoint(null);
    setXp(0);
    setHealth(100); healthRef.current = 100;
    setDefeatedEnemies([]); setQuestStarted(false); setQuestCompleted(false);
    setInventory({ potions: 2, coins: 0 }); setWeaponLevel(1); setArmorLevel(0);
    setIsDead(false); deadLockRef.current = false; setDeathCount(0); setRespawnToken((value) => value + 1);
    setEnemyResetToken((value) => value + 1);
    localStorage.removeItem("codequest-xp");
    localStorage.removeItem("codequest-gear");
    respawnPositionRef.current = { x: 0, y: 0.78, z: 0, label: "Starting point" };
    setInventory({ potions: 2, coins: 0 });
  };

  return (
    <div className="game-container">
      <Canvas shadows dpr={[1, 1.5]} camera={{ position: [0, 7, 12], fov: 55 }} gl={{ antialias: true }}>
        <World
          onCollect={handleCollect}
          crystalIds={crystalIds}
          unlockedIslands={unlockedIslands}
          onCheckpoint={handleCheckpoint}
          onQuestInteract={handleInteract}
          onAttack={() => setAttackPulse((value) => value + 1)}
          activeCheckpoint={activeCheckpoint}
          respawnPositionRef={respawnPositionRef}
          attackPulse={attackPulse}
          onEnemyDefeat={handleEnemyDefeat}
          healthRef={healthRef}
          onHealthChange={handleHealthChange}
          enemyResetToken={enemyResetToken}
          weaponLevel={weaponLevel}
          armorLevel={armorLevel}
          isDead={isDead}
          onPlayerDeath={handlePlayerDeath}
          respawnToken={respawnToken}
        />
      </Canvas>

      <div className="game-topbar">
        <div className="game-brand"><div className="game-brand-icon">✦</div><div><div className="game-title">CODEQUEST</div><div className="game-subtitle">OPEN WORLD ADVENTURE</div></div></div>
        <div className="game-level"><span className="level-dot" />{`WORLD 0${unlockedIslands} / ${activeIslandName.toUpperCase()}`}</div>
        <button className="game-exit" onClick={onExit}>✕ EXIT WORLD</button>
      </div>

      <div className="game-left-panel">
        <div className="panel-label">YOUR ADVENTURE</div>
        <div className="player-level">LEVEL {String(level).padStart(2, "0")}</div>
        <div className="level-caption">{xpInLevel} / 100 XP to next level</div>
        <div className="level-progress"><div className="level-progress-fill" style={{ width: `${xpInLevel}%` }} /></div>
        <div className="level-caption">{activeIslandName} · {islandCrystalCounts[unlockedIslands - 1]}/{unlockedIslands === 1 ? 10 : 8} crystals</div>
        <div className="panel-divider" />
        <div className="stat-row"><span className="stat-icon">◈</span><div><div className="stat-number">{crystalCount} / 34</div><div className="stat-name">MEMORY CRYSTALS</div></div></div>
        <div className="rpg-stats">
          <div className="rpg-stat-heading">VITALS</div>
          <div className="health-track"><div className="health-fill" style={{ width: `${health}%` }} /></div>
          <div className="health-caption">HEALTH {health} / 100</div>
          <div className="xp-caption">✦ {xp} TOTAL XP</div>
        </div>
        <div className="mission-info"><div className="mission-heading">CURRENT MISSION</div><div className="mission-description">{missionComplete ? "All four islands explored. You are a legend." : `Collect ${unlockedIslands === 1 ? 10 : 8} crystals on ${activeIslandName} to reveal the next island.`}</div></div>
        <div className="quest-card">
          <div className="mission-heading">VILLAGE QUEST</div>
          <div className="mission-description">{!questStarted ? "Speak to the Village Guide (E)." : questCompleted ? "Quest complete · +100 XP" : `Defeat slimes: ${defeatedEnemies.filter((id) => String(id).startsWith("green-")).length}/3 · Reward: 100 XP`}</div>
          <div className="dialogue-text">{dialogue}</div>
        </div>
        <div className="gear-actions">
          <button onClick={() => setShowInventory((value) => !value)}>INVENTORY</button>
          <button onClick={() => setShowQuestLog((value) => !value)}>QUEST LOG</button>
        </div>
        <div className="equipment-card">
          <div className="mission-heading">EQUIPMENT</div>
          <div className="equipment-line">Sword Lv. {weaponLevel} · Armor Lv. {armorLevel}</div>
          <button onClick={upgradeWeapon} disabled={weaponLevel >= 3 || inventory.coins < weaponLevel * 50}>UPGRADE SWORD · {weaponLevel * 50}G</button>
          <button onClick={upgradeArmor} disabled={armorLevel >= 3 || inventory.coins < (armorLevel + 1) * 40}>UPGRADE ARMOR · {(armorLevel + 1) * 40}G</button>
        </div>
        <div className="checkpoint-status"><span className="checkpoint-pulse" />{activeCheckpoint ? `CHECKPOINT: ${activeCheckpoint.label}` : "CHECKPOINT: STARTING POINT"}</div>
        <button className="reset-progress" onClick={resetProgress}>RESET PROGRESS</button>
      </div>

      {showInventory && <div className="rpg-window inventory-window">
        <button className="window-close" onClick={() => setShowInventory(false)}>×</button>
        <div className="mission-heading">ADVENTURER INVENTORY</div>
        <div className="inventory-item"><span>🧪 Health potion</span><strong>{inventory.potions}</strong></div>
        <div className="inventory-item"><span>🪙 Gold coins</span><strong>{inventory.coins} G</strong></div>
        <div className="inventory-item"><span>💎 Memory crystals</span><strong>{crystalCount}</strong></div>
        <button className="use-item" onClick={drinkPotion} disabled={inventory.potions <= 0 || health >= 100 || isDead}>USE POTION · RESTORE 40 HP</button>
      </div>}
      {showQuestLog && <div className="rpg-window quest-window">
        <button className="window-close" onClick={() => setShowQuestLog(false)}>×</button>
        <div className="mission-heading">QUEST LOG & ACHIEVEMENTS</div>
        <div className="log-entry">{questCompleted ? "✓" : "○"} Protect Green Island — {questCompleted ? "Complete" : "Defeat 3 slimes"}</div>
        <div className="log-entry">{islandCrystalCounts[0] >= 10 ? "✓" : "○"} Green Island — {islandCrystalCounts[0]}/10 crystals</div>
        <div className="log-entry">{islandCrystalCounts[1] >= 8 ? "✓" : "○"} Ancient Island — {islandCrystalCounts[1]}/8 crystals</div>
        <div className="log-entry">{islandCrystalCounts[2] >= 8 ? "✓" : "○"} Mystic Island — {islandCrystalCounts[2]}/8 crystals</div>
        <div className="log-entry">{islandCrystalCounts[3] >= 8 ? "✓" : "○"} Ember Island — {islandCrystalCounts[3]}/8 crystals</div>
        <div className="log-entry">{defeatedEnemies.some((id) => String(id).includes("guard")) ? "✓" : "○"} Boss Slayer — defeat an island guardian</div>
        <div className="log-entry">{deathCount === 0 ? "✓" : "○"} Untouchable — finish without dying</div>
      </div>}

      <div className="game-controls">
        <div className="controls-heading">CONTROLS</div>
        <div className="control-row"><div className="key-group"><span className="key">W</span><span className="key">A</span><span className="key">S</span><span className="key">D</span></div><span>Move</span></div>
        <div className="control-row"><span className="key space-key">SPACE</span><span>Jump</span></div>
        <div className="control-row"><span className="key space-key">SHIFT</span><span>Sprint</span></div>
        <div className="control-row"><span className="key">J</span><span>Sword attack</span></div>
        <div className="control-row"><span className="key">E</span><span>Talk / interact</span></div>
        <div className="control-row"><span className="key mouse-key">MOUSE</span><span>Rotate camera</span></div>
        <div className="control-row"><span className="key">SCROLL</span><span>Zoom</span></div>
        <div className="control-row"><span className="key">R</span><span>Reset camera</span></div>
        <div className="control-row"><span className="key">F</span><span>Respawn at checkpoint</span></div>
        <div className="control-row"><span className="key">I</span><span>Inventory button</span></div>
      </div>

      <div className={`game-bottom-message ${missionComplete ? "mission-complete" : ""}`}><span className="message-star">✦</span>{missionComplete ? "ALL FOUR ISLANDS CONQUERED — LEGENDARY EXPLORER!" : `EXPLORE ${activeIslandName.toUpperCase()} · COLLECT CRYSTALS · UNLOCK THE NEXT ISLAND`}</div>
      {isDead && <div className="death-overlay"><div className="death-card"><div className="death-skull">☠</div><div className="death-title">YOU HAVE FALLEN</div><p>Your journey ends here only if you choose to stop. Return to your last checkpoint and try again.</p><div className="death-meta">DEFEATS: {deathCount} · CHECKPOINT: {activeCheckpoint?.label || "STARTING POINT"}</div><button onClick={respawnPlayer}>RESPAWN AT CHECKPOINT</button></div></div>}
    </div>
  );
}
