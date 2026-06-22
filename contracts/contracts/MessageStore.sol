// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Single-recipient ciphertext store for DM, DEADDROP, and TIPLINE modes.
contract MessageStore {
    uint8 constant DM = 0;
    uint8 constant DEADDROP = 1;
    uint8 constant TIPLINE = 2;

    struct Message {
        address from;       // address(0) for TIPLINE
        address to;
        uint8   mode;
        bytes   ciphertext;
        uint64  createdAt;
        uint64  unlockAt;   // 0 = immediately readable
        bool    claimOnce;
        bool    claimed;
    }

    Message[] private _messages;
    mapping(address => uint256[]) private _inbox;
    mapping(address => uint256[]) private _sent;

    event Sent(uint256 indexed id, address indexed to, uint8 mode);
    event Claimed(uint256 indexed id, address indexed by);

    function send(address to, uint8 mode, bytes calldata ciphertext, uint64 unlockAt, bool claimOnce)
        external
        returns (uint256 id)
    {
        require(to != address(0), "no recipient");
        require(ciphertext.length > 0 && ciphertext.length <= 8192, "bad size");
        bool anon = mode == TIPLINE;
        id = _messages.length;
        _messages.push(Message({
            from: anon ? address(0) : msg.sender,
            to: to,
            mode: mode,
            ciphertext: ciphertext,
            createdAt: uint64(block.timestamp),
            unlockAt: unlockAt,
            claimOnce: claimOnce,
            claimed: false
        }));
        _inbox[to].push(id);
        if (!anon) _sent[msg.sender].push(id);
        emit Sent(id, to, mode);
    }

    function get(uint256 id) external view returns (Message memory) {
        Message memory m = _messages[id];
        require(block.timestamp >= m.unlockAt, "locked");
        return m;
    }

    function claim(uint256 id) external {
        Message storage m = _messages[id];
        require(m.to == msg.sender, "not recipient");
        require(block.timestamp >= m.unlockAt, "locked");
        require(!m.claimed, "already claimed");
        if (m.claimOnce) m.claimed = true;
        emit Claimed(id, msg.sender);
    }

    function inboxOf(address who) external view returns (uint256[] memory) { return _inbox[who]; }
    function sentBy(address who) external view returns (uint256[] memory) { return _sent[who]; }
    function count() external view returns (uint256) { return _messages.length; }
}
