// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

contract VendorRegistry is Ownable {
    mapping(address => bool) private _approvedVendors;

    event VendorAdded(address indexed vendor);
    event VendorRemoved(address indexed vendor);

    constructor() Ownable(msg.sender) {}

    function registerVendor(address vendor) external onlyOwner {
        require(vendor != address(0), "Invalid vendor address");
        require(!_approvedVendors[vendor], "Vendor already registered");
        _approvedVendors[vendor] = true;
        emit VendorAdded(vendor);
    }

    function removeVendor(address vendor) external onlyOwner {
        require(_approvedVendors[vendor], "Vendor not found");
        _approvedVendors[vendor] = false;
        emit VendorRemoved(vendor);
    }

    function isVendorApproved(address vendor) external view returns (bool) {
        return _approvedVendors[vendor];
    }
}