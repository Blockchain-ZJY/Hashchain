package com.example.hashchain.service;

import com.example.hashchain.model.Block;
import com.example.hashchain.model.Event;
import com.example.hashchain.util.HashUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import javax.annotation.PostConstruct;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class BlockService {
    private static final Logger logger = LoggerFactory.getLogger(BlockService.class);
    private static final int THRESHOLD = 32;

    @Autowired
    private CouchDBService couchDBService;

    private final ConcurrentLinkedQueue<Event> pendingEvents = new ConcurrentLinkedQueue<>();
    private final AtomicInteger blockIndex = new AtomicInteger(0);
    private String latestBlockHash = "0";

    @PostConstruct
    public void init() {
        logger.info("BlockService initializing... Attempting to resume from CouchDB.");
        List<Block> recent = couchDBService.getAllBlocks(1);
        if (!recent.isEmpty()) {
            Block latest = recent.get(0);
            this.latestBlockHash = latest.getHash();
            this.blockIndex.set(latest.getIndex());
            logger.info("Resumed from Block #{} with Hash: {}", latest.getIndex(), latest.getHash());
        } else {
            logger.info("No existing blocks found. Creating Genesis Block...");
            createGenesisBlock();
        }
    }

    private void createGenesisBlock() {
        List<Event> genesisEvents = new ArrayList<>();
        genesisEvents.add(new Event("genesis-0", "Genesis Block - System Initialized", System.currentTimeMillis()));

        long timestamp = System.currentTimeMillis();
        String merkleRoot = HashUtils.getMerkleRoot(genesisEvents);
        String header = "1" + timestamp + "0" + merkleRoot;
        String hash = HashUtils.applySha256(header);

        Block genesis = new Block(1, timestamp, "0", merkleRoot, genesisEvents, hash);
        try {
            couchDBService.saveBlock(genesis);
            this.latestBlockHash = hash;
            this.blockIndex.set(1);
            logger.info("Genesis Block created and saved.");
        } catch (Exception e) {
            logger.error("Failed to create Genesis Block: {}", e.getMessage());
        }
    }

    public void addEvent(Event event) {
        pendingEvents.add(event);
        logger.info("Event added: {}. Current pending: {}", event.getEventId(), pendingEvents.size());

        if (pendingEvents.size() >= THRESHOLD) {
            packBlock("Threshold Reached");
        }
    }

    @Scheduled(fixedDelay = 60000) // Every 1 minute
    public void scheduledPacking() {
        if (!pendingEvents.isEmpty()) {
            packBlock("Time Threshold Reached (1 min)");
        }
    }

    private synchronized void packBlock(String reason) {
        if (pendingEvents.isEmpty())
            return;

        logger.info("Starting block packaging. Reason: {}", reason);

        List<Event> eventsToPack = new ArrayList<>();
        while (!pendingEvents.isEmpty() && eventsToPack.size() < THRESHOLD) {
            eventsToPack.add(pendingEvents.poll());
        }

        long timestamp = System.currentTimeMillis();
        String merkleRoot = HashUtils.getMerkleRoot(eventsToPack);
        int index = blockIndex.incrementAndGet();

        // Calculate Block Hash: SHA256(index + timestamp + prevHash + merkleRoot)
        String header = index + String.valueOf(timestamp) + latestBlockHash + merkleRoot;
        String currentHash = HashUtils.applySha256(header);

        Block newBlock = new Block(index, timestamp, latestBlockHash, merkleRoot, eventsToPack, currentHash);

        try {
            couchDBService.saveBlock(newBlock);
            logger.info("Successfully saved Block #{} to CouchDB. Hash: {}", index, currentHash);
            latestBlockHash = currentHash;
        } catch (Exception e) {
            logger.error("Failed to save block to CouchDB: {}", e.getMessage());
            // In a real system, we might want to put events back or retry
        }
    }

    public Optional<Block> getBlockByHash(String hash) {
        return couchDBService.getBlock(hash);
    }

    public Optional<Block> getBlockByIndex(int index) {
        return couchDBService.findByIndex(index);
    }

    public List<Block> searchByEventData(String searchText) {
        return couchDBService.findByEventData(searchText);
    }

    public List<Block> getRecentBlocks(int limit) {
        return couchDBService.getAllBlocks(limit);
    }

    public List<String> getMerkleProof(String blockHash, String eventId) {
        Optional<Block> optBlock = couchDBService.getBlock(blockHash);
        if (!optBlock.isPresent())
            return new ArrayList<>();

        Block block = optBlock.get();
        List<Event> events = block.getEvents();
        int index = -1;
        for (int i = 0; i < events.size(); i++) {
            if (events.get(i).getEventId().equals(eventId)) {
                index = i;
                break;
            }
        }

        if (index == -1)
            return new ArrayList<>();
        return HashUtils.getMerkleProof(events, index);
    }

    public String getLatestBlockHash() {
        return latestBlockHash;
    }

    public java.util.Map<String, Object> getChainStats() {
        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("totalBlocks", blockIndex.get());
        stats.put("latestBlockHash", latestBlockHash);
        stats.put("pendingEventsCount", pendingEvents.size());
        stats.put("threshold", THRESHOLD);
        return stats;
    }

    public String validateChain() {
        logger.info("Starting full chain validation...");
        int totalBlocks = blockIndex.get();
        String expectedPrevHash = "0";

        for (int i = 1; i <= totalBlocks; i++) {
            Optional<Block> optBlock = couchDBService.findByIndex(i);
            if (!optBlock.isPresent()) {
                String msg = "Validation failed: Block #" + i + " is missing!";
                logger.error(msg);
                return msg;
            }

            Block block = optBlock.get();

            // 1. Verify links
            if (!block.getPrevHash().equals(expectedPrevHash)) {
                String msg = "Validation failed: Block #" + i + " prevHash mismatch. Expected " + expectedPrevHash
                        + ", got " + block.getPrevHash();
                logger.error(msg);
                return msg;
            }

            // 2. Verify Merkle Root
            String calculatedMerkleRoot = HashUtils.getMerkleRoot(block.getEvents());
            if (!block.getMerkleRoot().equals(calculatedMerkleRoot)) {
                String msg = "Validation failed: Block #" + i + " Merkle Root mismatch!";
                logger.error(msg);
                return msg;
            }

            // 3. Verify Block Hash
            String header = block.getIndex() + String.valueOf(block.getTimestamp()) + block.getPrevHash()
                    + block.getMerkleRoot();
            String calculatedHash = HashUtils.applySha256(header);
            if (!block.getHash().equals(calculatedHash)) {
                String msg = "Validation failed: Block #" + i + " hash mismatch! Calculated: " + calculatedHash
                        + ", Stored: " + block.getHash();
                logger.error(msg);
                return msg;
            }

            expectedPrevHash = block.getHash();
        }

        String msg = "Chain is valid and untampered.";
        logger.info(msg);
        return msg;
    }
}
