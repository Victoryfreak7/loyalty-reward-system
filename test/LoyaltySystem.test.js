import { expect } from "chai";
import hre from "hardhat";

const { ethers } = hre;

describe("Decentralized Loyalty Reward System", function () {
  let token, registry, engine;
  let admin, vendorA, vendorB, attacker, customer;

  beforeEach(async function () {
    [admin, vendorA, vendorB, attacker, customer] = await ethers.getSigners();

    const LoyaltyToken = await ethers.getContractFactory("LoyaltyToken");
    token = await LoyaltyToken.deploy();

    const VendorRegistry = await ethers.getContractFactory("VendorRegistry");
    registry = await VendorRegistry.deploy();

    const RewardEngine = await ethers.getContractFactory("RewardEngine");
    engine = await RewardEngine.deploy(
      await token.getAddress(),
      await registry.getAddress(),
      10,
    );

    await token.setRewardEngine(await engine.getAddress());
    await registry.registerVendor(vendorA.address);
    await registry.registerVendor(vendorB.address);
  });

  it("should prevent unauthorized vendors from issuing points", async function () {
    await expect(
      engine.connect(attacker).earnPoints(customer.address, 500),
    ).to.be.revertedWith("RewardEngine: caller is not an approved vendor");
  });

  it("should issue points accurately using integer division", async function () {
    await engine.connect(vendorA).earnPoints(customer.address, 250);
    expect(await token.balanceOf(customer.address)).to.equal(25n);
  });

  it("should enforce approval before redemption and burn tokens", async function () {
    await engine.connect(vendorA).earnPoints(customer.address, 1000);
    await token.connect(customer).approve(await engine.getAddress(), 40n);

    await expect(engine.connect(customer).redeemPoints(vendorB.address, 40n))
      .to.emit(engine, "PointsRedeemed")
      .withArgs(customer.address, vendorB.address, 40n);

    expect(await token.balanceOf(customer.address)).to.equal(60n);
    expect(await token.totalSupply()).to.equal(60n);
  });

  it("should fail redemption if target vendor is not approved", async function () {
    await engine.connect(vendorA).earnPoints(customer.address, 1000);
    await token.connect(customer).approve(await engine.getAddress(), 40n);

    await expect(
      engine.connect(customer).redeemPoints(attacker.address, 40n),
    ).to.be.revertedWith("RewardEngine: target vendor not approved");
  });
});
