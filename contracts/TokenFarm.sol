// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

// NUEVO: Importamos Ownable para usar el modifier `onlyOwner`
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import "./DappToken.sol";
import "./LPToken.sol";


/**
 * @title Proportional Token Farm
 * @notice Una granja de staking donde las recompensas se distribuyen proporcionalmente al total stakeado.
 */
// NUEVO: Heredamos de Ownable
contract TokenFarm is Ownable {
    // --- Variables de estado ---
    string public name = "Proportional Token Farm";
    // `owner` es heredado de Ownable

    DAppToken public dappToken;
    LPToken public lpToken;

    uint256 public constant REWARD_PER_BLOCK = 1e18; // Recompensa por bloque (total para todos los usuarios)
    uint256 public totalStakingBalance; // Total de tokens en staking

    address[] public stakers;
    mapping(address => uint256) public stakingBalance;
    mapping(address => uint256) public checkpoints;
    mapping(address => uint256) public pendingRewards;
    mapping(address => bool) public hasStaked;
    mapping(address => bool) public isStaking;

    // --- Eventos ---
    // NUEVO: Eventos definidos
    event Deposit(address indexed user, uint256 amount);
    event Withdraw(address indexed user, uint256 amount);
    event RewardsClaimed(address indexed user, uint256 amount);
    event RewardsDistributed(address indexed caller, uint256 blockNumber);


    // --- Constructor ---
    // NUEVO: Se pasa el owner inicial al constructor de Ownable
    constructor(address _dappToken, address _lpToken) Ownable(msg.sender) {
        // NUEVO: Se configuran las instancias de los contratos de token
        dappToken = DAppToken(_dappToken);
        lpToken = LPToken(_lpToken);
    }

    /**
     * @notice Deposita tokens LP para staking.
     * @param _amount Cantidad de tokens LP a depositar.
     */
    function deposit(uint256 _amount) external {
        // NUEVO: Actualizar recompensas pendientes antes de cualquier cambio de balance
        if(isStaking[msg.sender]) {
            _distributeRewards(msg.sender);
        }

        // NUEVO: Verificar que _amount sea mayor a 0
        require(_amount > 0, "Amount must be greater than 0");

        // NUEVO: Transferir tokens LP del usuario a este contrato
        lpToken.transferFrom(msg.sender, address(this), _amount);

        // NUEVO: Actualizar el balance de staking del usuario
        stakingBalance[msg.sender] += _amount;
        totalStakingBalance += _amount;

        // NUEVO: Si es la primera vez, agregarlo al array de stakers
        if (!hasStaked[msg.sender]) {
            stakers.push(msg.sender);
            hasStaked[msg.sender] = true;
        }

        // NUEVO: Actualizar el estado y el checkpoint del usuario
        isStaking[msg.sender] = true;
        checkpoints[msg.sender] = block.number;

        // NUEVO: Emitir evento de depósito
        emit Deposit(msg.sender, _amount);
    }

    /**
     * @notice Retira todos los tokens LP en staking.
     */
    function withdraw() external {
        // NUEVO: Verificar que el usuario está haciendo staking
        require(isStaking[msg.sender], "You are not staking");

        // NUEVO: Obtener el balance de staking del usuario
        uint256 balance = stakingBalance[msg.sender];
        require(balance > 0, "Staking balance must be > 0");
        
        // NUEVO: Actualizar recompensas pendientes antes de retirar
        _distributeRewards(msg.sender);
        
        // NUEVO: Restablecer stakingBalance y actualizar el total
        stakingBalance[msg.sender] = 0;
        totalStakingBalance -= balance;
        isStaking[msg.sender] = false;
        
        // NUEVO: Transferir los tokens LP de vuelta al usuario
        lpToken.transfer(msg.sender, balance);
        
        // NUEVO: Emitir evento de retiro
        emit Withdraw(msg.sender, balance);
    }

    /**
     * @notice Reclama recompensas pendientes.
     */
    function claimRewards() external {
        // NUEVO: Actualizar recompensas para incluir las últimas ganancias
        _distributeRewards(msg.sender);

        uint256 pendingAmount = pendingRewards[msg.sender];
        require(pendingAmount > 0, "No rewards to claim");

        // NUEVO: Restablecer recompensas pendientes y acuñar nuevos tokens
        pendingRewards[msg.sender] = 0;
        dappToken.mint(msg.sender, pendingAmount);

        // NUEVO: Emitir evento
        emit RewardsClaimed(msg.sender, pendingAmount);
    }

    /**
     * @notice Distribuye recompensas a todos los usuarios en staking.
     */
    function distributeRewardsAll() external onlyOwner {
        // NUEVO: Iterar sobre todos los stakers
        for (uint i = 0; i < stakers.length; i++) {
            address staker = stakers[i];
            if (isStaking[staker]) {
                _distributeRewards(staker);
            }
        }
        // NUEVO: Emitir evento
        emit RewardsDistributed(msg.sender, block.number);
    }

    /**
     * @notice Calcula y distribuye las recompensas para un beneficiario específico.
     */
    // NUEVO: Renombrada a _distributeRewards y marcada como internal
    function _distributeRewards(address _beneficiary) internal {
        // NUEVO: Verificar si hay algo que calcular
        if (totalStakingBalance == 0 || block.number <= checkpoints[_beneficiary]) {
            return;
        }

        // NUEVO: Calcular bloques pasados
        uint256 blocksPassed = block.number - checkpoints[_beneficiary];
        if (blocksPassed == 0) {
            return;
        }

        // NUEVO: Calcular la recompensa proporcional
        // (stakingBalance * REWARD_PER_BLOCK * blocksPassed) / totalStakingBalance
        uint256 userStake = stakingBalance[_beneficiary];
        uint256 totalRewardForPeriod = blocksPassed * REWARD_PER_BLOCK;
        uint256 reward = (userStake * totalRewardForPeriod) / totalStakingBalance;
        
        // NUEVO: Acumular recompensas
        pendingRewards[_beneficiary] += reward;

        // NUEVO: Actualizar el checkpoint del usuario
        checkpoints[_beneficiary] = block.number;
    }
}