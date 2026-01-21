package com.example.hashchain.util;

import com.example.hashchain.model.Event;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public class HashUtils {

    public static String applySha256(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1)
                    hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public static String getMerkleRoot(List<Event> events) {
        if (events == null || events.isEmpty())
            return "";

        List<String> tree = events.stream()
                .map(e -> applySha256(e.getEventId() + e.getTimestamp()))
                .collect(Collectors.toList());

        return constructMerkleTree(tree);
    }

    private static String constructMerkleTree(List<String> nodes) {
        if (nodes.size() == 1)
            return nodes.get(0);

        List<String> updatedNodes = new ArrayList<>();
        for (int i = 0; i < nodes.size(); i += 2) {
            if (i + 1 < nodes.size()) {
                updatedNodes.add(applySha256(nodes.get(i) + nodes.get(i + 1)));
            } else {
                updatedNodes.add(applySha256(nodes.get(i) + nodes.get(i)));
            }
        }
        return constructMerkleTree(updatedNodes);
    }

    /**
     * Generates a Merkle Proof for an event at a specific index.
     * A Merkle Proof is a list of hashes needed to reconstruct the root from a
     * leaf.
     */
    public static List<String> getMerkleProof(List<Event> events, int index) {
        if (events == null || events.isEmpty() || index < 0 || index >= events.size()) {
            return new ArrayList<>();
        }

        List<String> nodes = events.stream()
                .map(e -> applySha256(e.getEventId() + e.getTimestamp()))
                .collect(Collectors.toList());

        List<String> proof = new ArrayList<>();
        generateProofRecursive(nodes, index, proof);
        return proof;
    }

    private static void generateProofRecursive(List<String> nodes, int index, List<String> proof) {
        if (nodes.size() <= 1)
            return;

        List<String> updatedNodes = new ArrayList<>();
        for (int i = 0; i < nodes.size(); i += 2) {
            if (i + 1 < nodes.size()) {
                updatedNodes.add(applySha256(nodes.get(i) + nodes.get(i + 1)));
                if (i == index) {
                    proof.add(nodes.get(i + 1)); // Sibling is to the right
                } else if (i + 1 == index) {
                    proof.add(nodes.get(i)); // Sibling is to the left
                }
            } else {
                updatedNodes.add(applySha256(nodes.get(i) + nodes.get(i)));
                if (i == index) {
                    proof.add(nodes.get(i)); // Sibling is itself (odd number of nodes)
                }
            }
        }
        generateProofRecursive(updatedNodes, index / 2, proof);
    }
}
