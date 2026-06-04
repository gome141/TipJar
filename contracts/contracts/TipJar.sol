// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TipJar {
    struct Tip {
        address from;
        address to;
        uint256 amount;
        string message;
        string occasion;
        uint256 createdAt;
    }

    Tip[] public tips;
    mapping(address => uint256) public jarBalance;
    mapping(address => uint256[]) private received;
    mapping(address => uint256[]) private sent;

    function tip(address to, string calldata message, string calldata occasion) external payable returns (uint256) {
        require(msg.value > 0, "Send some tip");
        require(to != msg.sender, "Tip others");
        uint256 id = tips.length;
        tips.push(Tip(msg.sender, to, msg.value, message, occasion, block.timestamp));
        received[to].push(id);
        sent[msg.sender].push(id);
        jarBalance[to] += msg.value;
        payable(to).transfer(msg.value);
        return id;
    }

    function getJar(address addr) external view returns (uint256 balance, uint256[] memory tipIds) {
        return (jarBalance[addr], received[addr]);
    }

    function getTip(uint256 id) external view returns (Tip memory) { return tips[id]; }
    function getMySent() external view returns (uint256[] memory) { return sent[msg.sender]; }
    function totalTips() external view returns (uint256) { return tips.length; }
}
