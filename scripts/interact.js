const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Interactuando con los contratos TokenFarm...\n");

  const [owner, user1, user2] = await ethers.getSigners();
  console.log("👤 Owner:", owner.address);
  console.log("👤 User1:", user1.address);
  console.log("👤 User2:", user2.address);
  console.log("");

  const DAPP_TOKEN_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const LP_TOKEN_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const TOKEN_FARM_ADDRESS = "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0";

  const dappToken = await ethers.getContractAt("DAppToken", DAPP_TOKEN_ADDRESS);
  const lpToken = await ethers.getContractAt("LPToken", LP_TOKEN_ADDRESS);
  const tokenFarm = await ethers.getContractAt("TokenFarm", TOKEN_FARM_ADDRESS);

  console.log("📋 Información inicial de los contratos:");
  console.log("- DAppToken address:", await dappToken.getAddress());
  console.log("- LPToken address:", await lpToken.getAddress());
  console.log("- TokenFarm address:", await tokenFarm.getAddress());
  console.log("- TokenFarm name:", await tokenFarm.name());
  console.log("- DAppToken owner:", await dappToken.owner());
  console.log("");

  console.log("🪙 Minteando LP tokens para usuarios...");
  await lpToken.connect(owner).mint(user1.address, ethers.parseEther("1000"));
  await lpToken.connect(owner).mint(user2.address, ethers.parseEther("500"));

  console.log("✅ LP Tokens minteados:");
  console.log(
    "- User1 LP balance:",
    ethers.formatEther(await lpToken.balanceOf(user1.address))
  );
  console.log(
    "- User2 LP balance:",
    ethers.formatEther(await lpToken.balanceOf(user2.address))
  );
  console.log("");

  // 2. User1 hace staking
  console.log("📥 User1 haciendo staking de 100 LP tokens...");
  const stakeAmount1 = ethers.parseEther("100");

  // Aprobar tokens
  await lpToken.connect(user1).approve(tokenFarm.getAddress(), stakeAmount1);

  // Hacer deposit
  await tokenFarm.connect(user1).deposit(stakeAmount1);

  console.log("✅ Staking completado:");
  console.log(
    "- User1 staking balance:",
    ethers.formatEther(await tokenFarm.stakingBalance(user1.address))
  );
  console.log(
    "- Total staking balance:",
    ethers.formatEther(await tokenFarm.totalStakingBalance())
  );
  console.log("- User1 is staking:", await tokenFarm.isStaking(user1.address));
  console.log("");

  // 3. User2 también hace staking
  console.log("📥 User2 haciendo staking de 50 LP tokens...");
  const stakeAmount2 = ethers.parseEther("50");

  await lpToken.connect(user2).approve(tokenFarm.getAddress(), stakeAmount2);
  await tokenFarm.connect(user2).deposit(stakeAmount2);

  console.log("✅ Staking completado:");
  console.log(
    "- User2 staking balance:",
    ethers.formatEther(await tokenFarm.stakingBalance(user2.address))
  );
  console.log(
    "- Total staking balance:",
    ethers.formatEther(await tokenFarm.totalStakingBalance())
  );
  console.log("");

  // 4. Simular el paso del tiempo (minar bloques)
  console.log("⏰ Simulando el paso del tiempo (minando 10 bloques)...");
  for (let i = 0; i < 10; i++) {
    await ethers.provider.send("evm_mine");
  }
  console.log("✅ Bloques minados");
  console.log("");

  // 5. User1 reclama recompensas
  console.log("🎁 User1 reclamando recompensas...");

  const balanceBefore = await dappToken.balanceOf(user1.address);
  await tokenFarm.connect(user1).claimRewards();
  const balanceAfter = await dappToken.balanceOf(user1.address);

  console.log("✅ Recompensas reclamadas:");
  console.log(
    "- DAPP tokens recibidos:",
    ethers.formatEther(balanceAfter - balanceBefore)
  );
  console.log("- User1 DAPP balance total:", ethers.formatEther(balanceAfter));
  console.log("");

  // 6. User2 también reclama recompensas
  console.log("🎁 User2 reclamando recompensas...");

  const balance2Before = await dappToken.balanceOf(user2.address);
  await tokenFarm.connect(user2).claimRewards();
  const balance2After = await dappToken.balanceOf(user2.address);

  console.log("✅ Recompensas reclamadas:");
  console.log(
    "- DAPP tokens recibidos:",
    ethers.formatEther(balance2After - balance2Before)
  );
  console.log("- User2 DAPP balance total:", ethers.formatEther(balance2After));
  console.log("");

  // 7. User1 retira sus tokens
  console.log("📤 User1 retirando todos sus LP tokens...");

  const lpBalanceBefore = await lpToken.balanceOf(user1.address);
  await tokenFarm.connect(user1).withdraw();
  const lpBalanceAfter = await lpToken.balanceOf(user1.address);

  console.log("✅ Retiro completado:");
  console.log(
    "- LP tokens devueltos:",
    ethers.formatEther(lpBalanceAfter - lpBalanceBefore)
  );
  console.log(
    "- User1 staking balance:",
    ethers.formatEther(await tokenFarm.stakingBalance(user1.address))
  );
  console.log("- User1 is staking:", await tokenFarm.isStaking(user1.address));
  console.log(
    "- Total staking balance:",
    ethers.formatEther(await tokenFarm.totalStakingBalance())
  );
  console.log("");

  // 8. Estado final
  console.log("📊 Estado final:");
  console.log("=".repeat(50));
  console.log("User1:");
  console.log(
    "- LP tokens:",
    ethers.formatEther(await lpToken.balanceOf(user1.address))
  );
  console.log(
    "- DAPP tokens:",
    ethers.formatEther(await dappToken.balanceOf(user1.address))
  );
  console.log(
    "- Staking balance:",
    ethers.formatEther(await tokenFarm.stakingBalance(user1.address))
  );
  console.log("");
  console.log("User2:");
  console.log(
    "- LP tokens:",
    ethers.formatEther(await lpToken.balanceOf(user2.address))
  );
  console.log(
    "- DAPP tokens:",
    ethers.formatEther(await dappToken.balanceOf(user2.address))
  );
  console.log(
    "- Staking balance:",
    ethers.formatEther(await tokenFarm.stakingBalance(user2.address))
  );
  console.log("");
  console.log("TokenFarm:");
  console.log(
    "- Total staking balance:",
    ethers.formatEther(await tokenFarm.totalStakingBalance())
  );
  console.log(
    "- Contract LP balance:",
    ethers.formatEther(await lpToken.balanceOf(tokenFarm.getAddress()))
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
