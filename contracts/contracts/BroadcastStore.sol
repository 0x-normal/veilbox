// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice One-to-many encrypted broadcasts: AES body + per-subscriber ECIES-wrapped keys.
contract BroadcastStore {
    struct Broadcast { address author; bytes body; uint64 createdAt; }

    Broadcast[] private _broadcasts;
    mapping(uint256 => mapping(address => bytes)) private _wrappedKeys;
    mapping(address => address[]) private _subscribers;
    mapping(address => mapping(address => bool)) private _isSub;
    mapping(address => uint256[]) private _byAuthor;

    event Subscribed(address indexed author, address indexed subscriber);
    event Broadcasted(uint256 indexed id, address indexed author);

    function subscribe(address author) external {
        require(!_isSub[author][msg.sender], "already");
        _isSub[author][msg.sender] = true;
        _subscribers[author].push(msg.sender);
        emit Subscribed(author, msg.sender);
    }

    function subscribersOf(address author) external view returns (address[] memory) { return _subscribers[author]; }

    function publish(bytes calldata body, address[] calldata subs, bytes[] calldata wrapped)
        external
        returns (uint256 id)
    {
        require(subs.length == wrapped.length, "len mismatch");
        require(body.length > 0 && body.length <= 16384, "bad size");
        id = _broadcasts.length;
        _broadcasts.push(Broadcast({ author: msg.sender, body: body, createdAt: uint64(block.timestamp) }));
        for (uint256 i = 0; i < subs.length; i++) { _wrappedKeys[id][subs[i]] = wrapped[i]; }
        _byAuthor[msg.sender].push(id);
        emit Broadcasted(id, msg.sender);
    }

    function getBroadcast(uint256 id) external view returns (Broadcast memory) { return _broadcasts[id]; }
    function wrappedKeyFor(uint256 id, address sub) external view returns (bytes memory) { return _wrappedKeys[id][sub]; }
    function broadcastsByAuthor(address author) external view returns (uint256[] memory) { return _byAuthor[author]; }
}
