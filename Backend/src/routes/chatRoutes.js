import express from 'express'
import prisma from '../prismaClient.js'
import callLLM from '../llm/callLLM.js'
import { SENDER } from '../constants.js'

const router = express.Router()

// Temporary prompt, the real manager prompt comes on Day 2
const managerPrompt = 'You are the manager of a small team (a researcher, a writer and a coder). Answer quick questions directly and briefly. If the request is bigger work, tell the user to add it in the Tasks tab so the team can run it.'

// Send a message to the manager
router.post('/', async (req, res) => {
  try {
    const { message } = req.body ?? {}

    if (typeof message !== 'string') {
      return res.status(400).json({ message: 'Message must be a string' })
    }

    const cleanMessage = message.trim()
    if (cleanMessage === '' || cleanMessage.length > 2000) {
      return res.status(400).json({ message: 'Message must be 1-2000 characters' })
    }

    // Save the user's message first, so it stays even if the LLM fails
    const userMessage = await prisma.message.create({
      data: {
        sender: SENDER.USER,
        content: cleanMessage
      }
    })

    const reply = await callLLM(cleanMessage, managerPrompt)

    //Save the manager's reply
    const managerMessage = await prisma.message.create({
      data: {
        sender: SENDER.MANAGER,
        content: reply
      }
    })

    res.status(201).json({ userMessage, managerMessage })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Could not send message' })
  }
})

// Get the chat history, oldest first
router.get('/', async (req, res) => {
  try {
    const messages = await prisma.message.findMany({
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }]
    })
    res.json(messages)
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Could not fetch messages' })
  }
})

export default router