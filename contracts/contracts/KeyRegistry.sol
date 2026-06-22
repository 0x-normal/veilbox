// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Maps each address to its published public key (compressed/uncompressed bytes).
contract KeyRegistry {
    mapping(address => bytes) private _pubkeys;

    event KeyRegistered(address indexed user, bytes pubkey);

    function register(bytes calldata pubkey) external {
        require(pubkey.length > 0, "empty key");
        _pubkeys[msg.sender] = pubkey;
        emit KeyRegistered(msg.sender, pubkey);
    }

    function getKey(address who) external view returns (bytes memory) {
        return _pubkeys[who];
    }
}
