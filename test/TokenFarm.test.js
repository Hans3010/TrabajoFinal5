const { expect } = require("chai");
const { ethers } = require("hardhat");
const {
  loadFixture,
} = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("TokenFarm", function () {
  // Fixture para desplegar los contratos en cada test
  async function deployTokenFarmFixture() {
    const [owner, addr1, addr2] = await ethers.getSigners();

    // Desplegar DAppToken
    const DAppToken = await ethers.getContractFactory("DAppToken");
    const dappToken = await DAppToken.deploy(owner.address);

    // Desplegar LPToken
    const LPToken = await ethers.getContractFactory("LPToken");
    const lpToken = await LPToken.deploy(owner.address);

    // Desplegar TokenFarm
    const TokenFarm = await ethers.getContractFactory("TokenFarm");
    const tokenFarm = await TokenFarm.deploy(dappToken.target, lpToken.target);

    // Transferir ownership del DAppToken al TokenFarm
    await dappToken.transferOwnership(tokenFarm.target);

    // Mintear algunos LP tokens para testing
    await lpToken.mint(addr1.address, ethers.parseEther("1000"));
    await lpToken.mint(addr2.address, ethers.parseEther("500"));

    return { dappToken, lpToken, tokenFarm, owner, addr1, addr2 };
  }

  describe("Deployment", function () {
    it("Should set the right token addresses", async function () {
      const { dappToken, lpToken, tokenFarm } = await loadFixture(
        deployTokenFarmFixture
      );

      expect(await tokenFarm.dappToken()).to.equal(dappToken.target);
      expect(await tokenFarm.lpToken()).to.equal(lpToken.target);
    });

    it("Should set the right name", async function () {
      const { tokenFarm } = await loadFixture(deployTokenFarmFixture);

      expect(await tokenFarm.name()).to.equal("Proportional Token Farm");
    });

    it("TokenFarm should be the owner of DAppToken", async function () {
      const { dappToken, tokenFarm } = await loadFixture(
        deployTokenFarmFixture
      );

      expect(await dappToken.owner()).to.equal(tokenFarm.target);
    });
  });

  describe("Staking", function () {
    it("Should allow users to stake LP tokens", async function () {
      const { lpToken, tokenFarm, addr1 } = await loadFixture(
        deployTokenFarmFixture
      );

      const stakeAmount = ethers.parseEther("100");

      // Aprobar tokens para el contrato
      await lpToken.connect(addr1).approve(tokenFarm.target, stakeAmount);

      // Hacer stake usando deposit
      await tokenFarm.connect(addr1).deposit(stakeAmount);

      // Verificar que el balance de staking es correcto
      expect(await tokenFarm.stakingBalance(addr1.address)).to.equal(
        stakeAmount
      );
      expect(await tokenFarm.totalStakingBalance()).to.equal(stakeAmount);
    });

    it("Should fail if user tries to stake 0 tokens", async function () {
      const { tokenFarm, addr1 } = await loadFixture(deployTokenFarmFixture);

      await expect(tokenFarm.connect(addr1).deposit(0)).to.be.revertedWith(
        "Amount must be greater than 0"
      );
    });

    it("Should add staker to stakers array", async function () {
      const { lpToken, tokenFarm, addr1 } = await loadFixture(
        deployTokenFarmFixture
      );

      const stakeAmount = ethers.parseEther("100");

      await lpToken.connect(addr1).approve(tokenFarm.target, stakeAmount);
      await tokenFarm.connect(addr1).deposit(stakeAmount);

      expect(await tokenFarm.stakers(0)).to.equal(addr1.address);
      expect(await tokenFarm.hasStaked(addr1.address)).to.be.true;
    });
  });

  describe("Unstaking", function () {
    it("Should allow users to unstake LP tokens", async function () {
      const { lpToken, tokenFarm, addr1 } = await loadFixture(
        deployTokenFarmFixture
      );

      const stakeAmount = ethers.parseEther("100");

      // Stake first
      await lpToken.connect(addr1).approve(tokenFarm.target, stakeAmount);
      await tokenFarm.connect(addr1).deposit(stakeAmount);

      // Unstake using withdraw
      await tokenFarm.connect(addr1).withdraw();

      // Verificar que el balance volvió a 0
      expect(await tokenFarm.stakingBalance(addr1.address)).to.equal(0);
      expect(await tokenFarm.totalStakingBalance()).to.equal(0);
    });

    it("Should fail if user has no staked tokens", async function () {
      const { tokenFarm, addr1 } = await loadFixture(deployTokenFarmFixture);

      await expect(tokenFarm.connect(addr1).withdraw()).to.be.revertedWith(
        "You are not staking"
      );
    });
  });

  describe("Rewards", function () {
    it("Should calculate rewards correctly", async function () {
      const { lpToken, tokenFarm, dappToken, addr1 } = await loadFixture(
        deployTokenFarmFixture
      );

      const stakeAmount = ethers.parseEther("100");

      // Stake tokens
      await lpToken.connect(addr1).approve(tokenFarm.target, stakeAmount);
      await tokenFarm.connect(addr1).deposit(stakeAmount);

      // Simular el paso de algunos bloques
      for (let i = 0; i < 5; i++) {
        await ethers.provider.send("evm_mine");
      }

      // Claim rewards
      await tokenFarm.connect(addr1).claimRewards();

      // Verificar que el usuario recibió tokens de recompensa
      const balance = await dappToken.balanceOf(addr1.address);
      expect(balance).to.be.gt(0);
    });
  });
});
