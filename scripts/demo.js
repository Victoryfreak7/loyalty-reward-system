const hre = require("hardhat");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  console.clear();
  console.log(
    "====================================================================",
  );
  console.log(
    "   CASE STUDY DEMO: DECENTRALIZED LOYALTY REWARD SYSTEM            ",
  );
  console.log(
    "   Architecture: LoyaltyToken | VendorRegistry | RewardEngine       ",
  );
  console.log(
    "====================================================================\n",
  );

  const [
    admin,
    vendorA,
    vendorB,
    attackerVendorC,
    customer1,
    customer2,
    customer3,
  ] = await hre.ethers.getSigners();

  console.log("-> Participant Accounts Initialized:");
  console.log(`   Admin (Owner)           : ${admin.address}`);
  console.log(`   Vendor A (Coffee Shop)  : ${vendorA.address}`);
  console.log(`   Vendor B (Bookstore)    : ${vendorB.address}`);
  console.log(`   Vendor C (Unauthorized) : ${attackerVendorC.address}`);
  console.log(`   Customer 1              : ${customer1.address}\n`);
  await sleep(1500);

  // 1. DEPLOYMENT
  console.log("[1] Deploying Modular Smart Contracts...");
  const LoyaltyToken = await hre.ethers.getContractFactory("LoyaltyToken");
  const token = await LoyaltyToken.deploy();
  await token.waitForDeployment();

  const VendorRegistry = await hre.ethers.getContractFactory("VendorRegistry");
  const registry = await VendorRegistry.deploy();
  await registry.waitForDeployment();

  const RewardEngine = await hre.ethers.getContractFactory("RewardEngine");
  const engine = await RewardEngine.deploy(
    await token.getAddress(),
    await registry.getAddress(),
    10,
  );
  await engine.waitForDeployment();

  await (await token.setRewardEngine(await engine.getAddress())).wait();

  console.log(`   ✔ LoyaltyToken deployed at   : ${await token.getAddress()}`);
  console.log(
    `   ✔ VendorRegistry deployed at : ${await registry.getAddress()}`,
  );
  console.log(`   ✔ RewardEngine deployed at   : ${await engine.getAddress()}`);
  console.log(`   ✔ RewardEngine authorized to mint/burn on LoyaltyToken\n`);
  await sleep(1500);

  // 2. VENDOR REGISTRATION & ACCESS-CONTROL CHECK
  console.log("[2] Whitelisting Authorized Merchants & Threat Model Check...");
  await (await registry.connect(admin).registerVendor(vendorA.address)).wait();
  await (await registry.connect(admin).registerVendor(vendorB.address)).wait();
  console.log(`   ✔ Registered Vendor A (${vendorA.address})`);
  console.log(`   ✔ Registered Vendor B (${vendorB.address})`);

  console.log(
    "   ! Testing Adversarial Action: Unauthorized Vendor C calls earnPoints()...",
  );
  try {
    await engine.connect(attackerVendorC).earnPoints(customer1.address, 500);
    console.log("   ❌ ERROR: Unauthorized call succeeded!");
  } catch (err) {
    console.log(
      "   ✔ ACCESS CONTROL ENFORCED: Transaction reverted as expected.\n",
    );
  }
  await sleep(1500);

  // 3. POINT ISSUANCE
  console.log("[3] Issuing Loyalty Points (Purchase at Vendor A)...");
  const issueTx = await engine
    .connect(vendorA)
    .earnPoints(customer1.address, 1000);
  const issueReceipt = await issueTx.wait();
  const balance1 = await token.balanceOf(customer1.address);

  console.log(
    `   ✔ Purchase: 1,000 currency units @ Rate = 10 -> Minted: ${balance1} LOYAL`,
  );
  console.log(
    `   📊 Single Issuance Gas Used: ${issueReceipt.gasUsed.toString()} gas\n`,
  );
  await sleep(1500);

  // 4. BATCH ISSUANCE BENCHMARK
  console.log("[4] Executing Batch Issuance Benchmark (3 Customers)...");
  const batchTx = await engine
    .connect(vendorA)
    .batchEarnPoints(
      [customer1.address, customer2.address, customer3.address],
      [500, 500, 500],
    );
  const batchReceipt = await batchTx.wait();
  const perCustomerGas = Math.round(Number(batchReceipt.gasUsed) / 3);
  console.log(`   ✔ Batch of 3 customers processed in single tx.`);
  console.log(`   📊 Total Batch Gas: ${batchReceipt.gasUsed.toString()} gas`);
  console.log(`   📊 Amortized Gas Per Customer: ~${perCustomerGas} gas\n`);
  await sleep(1500);

  // 5. CROSS-VENDOR REDEMPTION
  console.log(
    "[5] Cross-Vendor Redemption (Customer spends points at Vendor B)...",
  );
  const redeemAmount = 40n;

  console.log(
    `   -> Step 5a: Customer 1 calls ERC-20 approve() for ${redeemAmount} LOYAL...`,
  );
  const approveTx = await token
    .connect(customer1)
    .approve(await engine.getAddress(), redeemAmount);
  await approveTx.wait();

  console.log(
    `   -> Step 5b: Customer 1 calls redeemPoints() specifying Vendor B...`,
  );
  const redeemTx = await engine
    .connect(customer1)
    .redeemPoints(vendorB.address, redeemAmount);
  const redeemReceipt = await redeemTx.wait();

  const finalBalance = await token.balanceOf(customer1.address);
  const finalSupply = await token.totalSupply();

  console.log(
    `   ✔ Customer 1 Updated Balance : ${finalBalance.toString()} LOYAL`,
  );
  console.log(
    `   ✔ Total Circulating Supply  : ${finalSupply.toString()} LOYAL (Tokens burned)`,
  );
  console.log(
    `   📊 Redemption Gas Used       : ${redeemReceipt.gasUsed.toString()} gas\n`,
  );

  console.log(
    "====================================================================",
  );
  console.log(
    "   DEMO COMPLETED SUCCESSFULLY — PROOF OF ARCHITECTURE VERIFIED     ",
  );
  console.log(
    "====================================================================",
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
