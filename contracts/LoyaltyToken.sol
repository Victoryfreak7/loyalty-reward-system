// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract LoyaltyToken is ERC20, Ownable {
    address public rewardEngine;

    event RewardEngineUpdated(address indexed newEngine);

    modifier onlyRewardEngine() {
        require(msg.sender == rewardEngine, "LoyaltyToken: caller is not reward engine");
        _;
    }

    constructor() ERC20("LoyaltyToken", "LOYAL") Ownable(msg.sender) {}

    function setRewardEngine(address _rewardEngine) external onlyOwner {
        require(_rewardEngine != address(0), "Invalid address");
        rewardEngine = _rewardEngine;
        emit RewardEngineUpdated(_rewardEngine);
    }

    function mint(address to, uint256 amount) external onlyRewardEngine {
        _mint(to, amount);
    }

    function burnFromAccount(address account, uint256 amount) external onlyRewardEngine {
        _spendAllowance(account, msg.sender, amount);
        _burn(account, amount);
    }
}