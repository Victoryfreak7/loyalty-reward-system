// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./LoyaltyToken.sol";
import "./VendorRegistry.sol";

contract RewardEngine {
    LoyaltyToken public immutable loyaltyToken;
    VendorRegistry public immutable vendorRegistry;
    uint256 public immutable rewardRate; // e.g., 10 => 1 point per 10 currency units

    event PointsIssued(address indexed vendor, address indexed customer, uint256 purchaseValue, uint256 pointsIssued);
    event PointsRedeemed(address indexed customer, address indexed vendor, uint256 pointsRedeemed);

    modifier onlyApprovedVendor() {
        require(vendorRegistry.isVendorApproved(msg.sender), "RewardEngine: caller is not an approved vendor");
        _;
    }

    constructor(address _tokenAddress, address _registryAddress, uint256 _rewardRate) {
        require(_rewardRate > 0, "Reward rate must be > 0");
        loyaltyToken = LoyaltyToken(_tokenAddress);
        vendorRegistry = VendorRegistry(_registryAddress);
        rewardRate = _rewardRate;
    }

    function earnPoints(address customer, uint256 purchaseValue) external onlyApprovedVendor {
        require(customer != address(0), "Invalid customer address");
        uint256 points = purchaseValue / rewardRate;
        require(points > 0, "Purchase value insufficient for points");

        loyaltyToken.mint(customer, points);
        emit PointsIssued(msg.sender, customer, purchaseValue, points);
    }

    function batchEarnPoints(address[] calldata customers, uint256[] calldata purchaseValues) external onlyApprovedVendor {
        require(customers.length == purchaseValues.length, "Array length mismatch");
        for (uint256 i = 0; i < customers.length; i++) {
            require(customers[i] != address(0), "Invalid customer address");
            uint256 points = purchaseValues[i] / rewardRate;
            if (points > 0) {
                loyaltyToken.mint(customers[i], points);
                emit PointsIssued(msg.sender, customers[i], purchaseValues[i], points);
            }
        }
    }

    function redeemPoints(address vendor, uint256 amount) external {
        require(vendorRegistry.isVendorApproved(vendor), "RewardEngine: target vendor not approved");
        require(amount > 0, "Amount must be > 0");

        loyaltyToken.burnFromAccount(msg.sender, amount);
        emit PointsRedeemed(msg.sender, vendor, amount);
    }
}